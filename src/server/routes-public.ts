import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { Request, Response } from 'express';
import multer from 'multer';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  announcements,
  awarenessArticles,
  complaintAttachments,
  complaintStatusHistory,
  complaints,
  contactMessages,
  feedback,
  partnerApplications,
  processingPartners,
  technicalSupportTickets,
  wasteAttachments,
  wasteCollectionHistory,
  wasteRequests,
  websiteSettings,
} from '../db/schema.ts';
import { getClientIp } from './auth.ts';
import { dispatchConfiguredNotifications } from './notifications.ts';
import {
  checkRateLimit,
  ensureStorageDir,
  generateReferenceCode,
  sanitizeFilename,
  STORAGE_ROOT,
  validateMagicBytes,
} from './security.ts';
import { ensureReferenceData } from './seed.ts';

export const publicRouter = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // hard ceiling before checking configurable website_settings limit
    files: 10,
  },
});

async function getUploadLimits(): Promise<{ maxFileSizeBytes: number; maxFiles: number }> {
  const [settings] = await db.select().from(websiteSettings).limit(1);
  const maxMb = settings?.maxFileSizeMb ?? 5;
  const maxFiles = settings?.maxFilesPerSubmission ?? 5;
  return {
    maxFileSizeBytes: Math.max(1, Math.min(maxMb, 20)) * 1024 * 1024,
    maxFiles: Math.max(1, Math.min(maxFiles, 10)),
  };
}

function cleanText(value: unknown, maxLen = 4000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parseOptionalCoord(val: unknown): number | null {
  if (val === undefined || val === null || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function saveValidatedBuffer(
  subdir: string,
  buffer: Buffer,
  originalName: string,
): { relativePath: string; originalFilename: string; mimeType: string; fileSize: number } {
  const validated = validateMagicBytes(buffer, originalName);
  if (!validated) {
    throw new Error(`Unsupported or invalid file signature for "${sanitizeFilename(originalName)}". Only genuine JPG, JPEG, PNG, and PDF files are permitted.`);
  }
  const dir = ensureStorageDir(subdir);
  const diskFilename = `${crypto.randomUUID()}${validated.extension}`;
  const fullPath = path.join(dir, diskFilename);
  fs.writeFileSync(fullPath, buffer);
  const relativePath = path.relative(STORAGE_ROOT, fullPath);
  return {
    relativePath,
    originalFilename: sanitizeFilename(originalName),
    mimeType: validated.detectedMime,
    fileSize: buffer.length,
  };
}

// Public bootstrap: settings, published announcements, awareness articles, verified facility directory
publicRouter.get('/bootstrap', async (_req: Request, res: Response) => {
  try {
    await ensureReferenceData();

    const [settings] = await db.select().from(websiteSettings).limit(1);
    const publishedAnnouncements = await db
      .select({
        id: announcements.id,
        titleEn: announcements.titleEn,
        titleHi: announcements.titleHi,
        summaryEn: announcements.summaryEn,
        summaryHi: announcements.summaryHi,
        bodyEn: announcements.bodyEn,
        bodyHi: announcements.bodyHi,
        category: announcements.category,
        publishedAt: announcements.publishedAt,
      })
      .from(announcements)
      .where(eq(announcements.isPublished, true))
      .orderBy(desc(announcements.publishedAt));

    const articles = await db
      .select()
      .from(awarenessArticles)
      .where(eq(awarenessArticles.isPublished, true))
      .orderBy(asc(awarenessArticles.sortOrder));

    const verifiedFacilities = await db
      .select({
        id: processingPartners.id,
        name: processingPartners.name,
        organisationType: processingPartners.organisationType,
        city: processingPartners.city,
        address: processingPartners.address,
        latitude: processingPartners.latitude,
        longitude: processingPartners.longitude,
        servicesSupported: processingPartners.servicesSupported,
      })
      .from(processingPartners)
      .where(eq(processingPartners.isVerified, true));

    res.json({
      settings: settings || null,
      announcements: publishedAnnouncements,
      awarenessArticles: articles,
      verifiedFacilities: verifiedFacilities.filter((f) => f.latitude !== null && f.longitude !== null),
    });
  } catch (err) {
    console.error('Public bootstrap failed:', err);
    res.status(500).json({ error: 'Unable to load public portal configuration.' });
  }
});

// Submit a civic complaint (WaterWatch, WasteWatch, DrainCare) - NO LOGIN REQUIRED
publicRouter.post('/complaints', upload.array('attachments', 10), async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pub_complaint:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({
      error: `Too many submissions from your network. Please wait ${limit.retryAfterSeconds} seconds and try again.`,
    });
  }

  // Honeypot anti-spam trap
  if (req.body?._website_hp && String(req.body._website_hp).trim().length > 0) {
    return res.status(400).json({ error: 'Invalid submission.' });
  }

  try {
    await ensureReferenceData();

    const category = cleanText(req.body?.category, 40);
    if (!['waterwatch', 'wastewatch', 'draincare'].includes(category)) {
      return res.status(400).json({ error: 'Invalid complaint service category.' });
    }

    const problemType = cleanText(req.body?.problemType, 160);
    const description = cleanText(req.body?.description, 5000);
    const address = cleanText(req.body?.address, 400);
    const locality = cleanText(req.body?.locality, 160);
    const city = cleanText(req.body?.city, 120);
    const state = cleanText(req.body?.state, 120);
    const pinCode = cleanText(req.body?.pinCode, 12);

    if (!problemType || !description || !address || !locality || !city || !state || !pinCode) {
      return res.status(400).json({
        error: 'Please complete all required location, problem type, and description fields.',
      });
    }
    if (description.length < 10) {
      return res.status(400).json({ error: 'Please provide a more detailed description (at least 10 characters).' });
    }
    if (!/^[0-9]{4,10}$/.test(pinCode)) {
      return res.status(400).json({ error: 'Please enter a valid numeric PIN / postal code.' });
    }

    const citizenName = cleanText(req.body?.citizenName, 120) || null;
    const citizenPhone = cleanText(req.body?.citizenPhone, 30) || null;
    const citizenEmail = cleanText(req.body?.citizenEmail, 160) || null;
    if (citizenEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(citizenEmail)) {
      return res.status(400).json({ error: 'Please provide a valid optional email address.' });
    }

    const latitude = parseOptionalCoord(req.body?.latitude);
    const longitude = parseOptionalCoord(req.body?.longitude);
    if ((latitude !== null && (latitude < -90 || latitude > 90)) || (longitude !== null && (longitude < -180 || longitude > 180))) {
      return res.status(400).json({ error: 'Invalid GPS coordinates.' });
    }

    const files = (req.files as Express.Multer.File[]) || [];
    const { maxFileSizeBytes, maxFiles } = await getUploadLimits();
    if (files.length > maxFiles) {
      return res.status(400).json({ error: `Maximum ${maxFiles} attachments allowed per submission.` });
    }

    const savedFiles: Array<{
      relativePath: string;
      originalFilename: string;
      mimeType: string;
      fileSize: number;
    }> = [];

    const now = new Date();
    const subdir = path.join('complaints', String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, '0'));

    for (const file of files) {
      if (file.size > maxFileSizeBytes) {
        return res.status(400).json({
          error: `File "${sanitizeFilename(file.originalname)}" exceeds the ${Math.round(maxFileSizeBytes / (1024 * 1024))} MB limit.`,
        });
      }
      const saved = saveValidatedBuffer(subdir, file.buffer, file.originalname);
      savedFiles.push(saved);
    }

    const prefixMap: Record<string, string> = {
      waterwatch: 'WW',
      wastewatch: 'WS',
      draincare: 'DC',
    };
    const complaintNumber = generateReferenceCode(prefixMap[category]);

    const inserted = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(complaints)
        .values({
          complaintNumber,
          category,
          problemType,
          description,
          address,
          locality,
          city,
          state,
          pinCode,
          latitude,
          longitude,
          citizenName,
          citizenPhone,
          citizenEmail,
          status: 'received',
        })
        .returning({
          id: complaints.id,
          complaintNumber: complaints.complaintNumber,
          category: complaints.category,
          problemType: complaints.problemType,
          createdAt: complaints.createdAt,
        });

      if (savedFiles.length > 0) {
        await tx.insert(complaintAttachments).values(
          savedFiles.map((sf) => ({
            complaintId: created.id,
            storagePath: sf.relativePath,
            originalFilename: sf.originalFilename,
            mimeType: sf.mimeType,
            fileSize: sf.fileSize,
            fileRole: 'citizen',
          })),
        );
      }

      await tx.insert(complaintStatusHistory).values({
        complaintId: created.id,
        previousStatus: null,
        newStatus: 'received',
        publicSafeMessage: 'Submission received successfully by PUBLIC SETU.',
      });

      return created;
    });

    // Fire configured notifications asynchronously without blocking response
    dispatchConfiguredNotifications({
      notificationType: 'complaint_received',
      recipientEmail: citizenEmail,
      recipientPhone: citizenPhone,
      subject: `PUBLIC SETU Acknowledgement: ${inserted.complaintNumber}`,
      textBody: `Your civic complaint has been received by PUBLIC SETU.\n\nAcknowledgement Number: ${inserted.complaintNumber}\nService Category: ${inserted.category}\nSubmitted At: ${inserted.createdAt.toISOString()}\n\nPlease retain this reference number for your records.`,
      smsBody: `PUBLIC SETU received your submission. Ref: ${inserted.complaintNumber}`,
      relatedEntityType: 'complaint',
      relatedEntityId: inserted.id,
    }).catch(() => {});

    // Citizen privacy rule: NEVER return description, contacts, or internal database IDs
    return res.status(201).json({
      acknowledgementNumber: inserted.complaintNumber,
      submittedAt: inserted.createdAt.toISOString(),
      category: inserted.category,
      problemType: inserted.problemType,
    });
  } catch (err: any) {
    console.error('Complaint submission error:', err);
    return res.status(400).json({
      error: err?.message || 'Unable to save complaint. Please verify your inputs and try again.',
    });
  }
});

// Submit a waste registration (OrganicConnect, AnimalWaste Connect) - NO LOGIN REQUIRED
publicRouter.post('/waste-requests', upload.array('attachments', 10), async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pub_waste:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({
      error: `Too many requests from your network. Please wait ${limit.retryAfterSeconds} seconds.`,
    });
  }

  if (req.body?._website_hp && String(req.body._website_hp).trim().length > 0) {
    return res.status(400).json({ error: 'Invalid submission.' });
  }

  try {
    await ensureReferenceData();

    const category = cleanText(req.body?.category, 40);
    if (!['organic_connect', 'animal_waste_connect'].includes(category)) {
      return res.status(400).json({ error: 'Invalid waste service category.' });
    }

    const wasteType = cleanText(req.body?.wasteType, 140);
    const approximateQuantity = cleanText(req.body?.approximateQuantity, 60);
    const unit = cleanText(req.body?.unit, 40);
    const address = cleanText(req.body?.address, 400);
    const locality = cleanText(req.body?.locality, 160);
    const city = cleanText(req.body?.city, 120);
    const state = cleanText(req.body?.state, 120);
    const pinCode = cleanText(req.body?.pinCode, 12);
    const availableCollectionDate = cleanText(req.body?.availableCollectionDate, 40) || null;
    const collectionFrequency = cleanText(req.body?.collectionFrequency, 40) || null;
    const description = cleanText(req.body?.description, 4000);

    if (!wasteType || !approximateQuantity || !unit || !address || !locality || !city || !state || !pinCode || !description) {
      return res.status(400).json({ error: 'Please complete all required waste registration fields.' });
    }

    const citizenName = cleanText(req.body?.citizenName, 120) || null;
    const citizenPhone = cleanText(req.body?.citizenPhone, 30) || null;
    const citizenEmail = cleanText(req.body?.citizenEmail, 160) || null;
    if (citizenEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(citizenEmail)) {
      return res.status(400).json({ error: 'Please provide a valid optional email address.' });
    }

    const latitude = parseOptionalCoord(req.body?.latitude);
    const longitude = parseOptionalCoord(req.body?.longitude);

    const files = (req.files as Express.Multer.File[]) || [];
    const { maxFileSizeBytes, maxFiles } = await getUploadLimits();
    if (files.length > maxFiles) {
      return res.status(400).json({ error: `Maximum ${maxFiles} attachments allowed per submission.` });
    }

    const savedFiles: Array<{
      relativePath: string;
      originalFilename: string;
      mimeType: string;
      fileSize: number;
    }> = [];

    const now = new Date();
    const subdir = path.join('waste', String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, '0'));

    for (const file of files) {
      if (file.size > maxFileSizeBytes) {
        return res.status(400).json({
          error: `File "${sanitizeFilename(file.originalname)}" exceeds the ${Math.round(maxFileSizeBytes / (1024 * 1024))} MB limit.`,
        });
      }
      const saved = saveValidatedBuffer(subdir, file.buffer, file.originalname);
      savedFiles.push(saved);
    }

    const requestNumber = generateReferenceCode(category === 'organic_connect' ? 'OC' : 'AW');

    const inserted = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(wasteRequests)
        .values({
          requestNumber,
          category,
          wasteType,
          approximateQuantity,
          unit,
          address,
          locality,
          city,
          state,
          pinCode,
          latitude,
          longitude,
          availableCollectionDate,
          collectionFrequency,
          description,
          citizenName,
          citizenPhone,
          citizenEmail,
          status: 'received',
        })
        .returning({
          id: wasteRequests.id,
          requestNumber: wasteRequests.requestNumber,
          category: wasteRequests.category,
          wasteType: wasteRequests.wasteType,
          createdAt: wasteRequests.createdAt,
        });

      if (savedFiles.length > 0) {
        await tx.insert(wasteAttachments).values(
          savedFiles.map((sf) => ({
            wasteRequestId: created.id,
            storagePath: sf.relativePath,
            originalFilename: sf.originalFilename,
            mimeType: sf.mimeType,
            fileSize: sf.fileSize,
          })),
        );
      }

      await tx.insert(wasteCollectionHistory).values({
        wasteRequestId: created.id,
        previousStatus: null,
        newStatus: 'received',
        notes: 'Waste registration submitted by citizen.',
      });

      return created;
    });

    dispatchConfiguredNotifications({
      notificationType: 'waste_request_received',
      recipientEmail: citizenEmail,
      recipientPhone: citizenPhone,
      subject: `PUBLIC SETU Waste Registration Acknowledgement: ${inserted.requestNumber}`,
      textBody: `Your waste registration has been received by PUBLIC SETU.\n\nAcknowledgement Number: ${inserted.requestNumber}\nService: ${inserted.category}\nSubmitted At: ${inserted.createdAt.toISOString()}\n\nOur team will verify suitability before assigning an authorised processing partner.`,
      smsBody: `PUBLIC SETU received your waste registration. Ref: ${inserted.requestNumber}`,
      relatedEntityType: 'waste_request',
      relatedEntityId: inserted.id,
    }).catch(() => {});

    return res.status(201).json({
      acknowledgementNumber: inserted.requestNumber,
      submittedAt: inserted.createdAt.toISOString(),
      category: inserted.category,
      problemType: inserted.wasteType,
    });
  } catch (err: any) {
    console.error('Waste registration error:', err);
    return res.status(400).json({
      error: err?.message || 'Unable to submit waste registration.',
    });
  }
});

// Contact Us submission
publicRouter.post('/contact', async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pub_contact:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Too many contact messages. Please try again later.' });
  }
  if (req.body?._website_hp && String(req.body._website_hp).trim().length > 0) {
    return res.status(400).json({ error: 'Invalid submission.' });
  }

  try {
    const fullName = cleanText(req.body?.fullName, 140);
    const email = cleanText(req.body?.email, 160);
    const subject = cleanText(req.body?.subject, 200);
    const message = cleanText(req.body?.message, 4000);

    if (!fullName || !email || !subject || !message) {
      return res.status(400).json({ error: 'All contact fields are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const [created] = await db
      .insert(contactMessages)
      .values({ fullName, email, subject, message, status: 'new' })
      .returning({ id: contactMessages.id, createdAt: contactMessages.createdAt });

    dispatchConfiguredNotifications({
      notificationType: 'contact_message_received',
      recipientEmail: email,
      subject: `PUBLIC SETU Contact Confirmation: ${subject}`,
      textBody: `Dear ${fullName},\n\nThank you for contacting PUBLIC SETU. Your message regarding "${subject}" has been logged for review by our coordination team.`,
      relatedEntityType: 'contact_message',
      relatedEntityId: created.id,
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      submittedAt: created.createdAt.toISOString(),
    });
  } catch (err) {
    console.error('Contact form error:', err);
    return res.status(500).json({ error: 'Failed to save your contact message.' });
  }
});

// Feedback & Suggestions submission
publicRouter.post('/feedback', async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pub_feedback:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Too many feedback submissions. Please try again later.' });
  }
  if (req.body?._website_hp && String(req.body._website_hp).trim().length > 0) {
    return res.status(400).json({ error: 'Invalid submission.' });
  }

  try {
    const name = cleanText(req.body?.name, 120) || null;
    const email = cleanText(req.body?.email, 160) || null;
    const category = cleanText(req.body?.category, 100);
    const message = cleanText(req.body?.message, 3000);
    const rawRating = req.body?.rating;
    const rating =
      rawRating !== undefined && rawRating !== null && rawRating !== ''
        ? Math.min(5, Math.max(1, Math.round(Number(rawRating))))
        : null;

    if (!category || !message) {
      return res.status(400).json({ error: 'Feedback category and message are required.' });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid optional email address.' });
    }

    const [created] = await db
      .insert(feedback)
      .values({ name, email, category, message, rating: Number.isFinite(rating) ? rating : null, status: 'new' })
      .returning({ id: feedback.id, createdAt: feedback.createdAt });

    return res.status(201).json({
      success: true,
      submittedAt: created.createdAt.toISOString(),
    });
  } catch (err) {
    console.error('Feedback form error:', err);
    return res.status(500).json({ error: 'Failed to submit feedback.' });
  }
});

// Partner With Us enquiry
publicRouter.post('/partner-applications', upload.single('document'), async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pub_partner:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }
  if (req.body?._website_hp && String(req.body._website_hp).trim().length > 0) {
    return res.status(400).json({ error: 'Invalid submission.' });
  }

  try {
    const organisationName = cleanText(req.body?.organisationName, 200);
    const organisationType = cleanText(req.body?.organisationType, 100);
    const contactPerson = cleanText(req.body?.contactPerson, 140);
    const email = cleanText(req.body?.email, 160);
    const phone = cleanText(req.body?.phone, 40);
    const address = cleanText(req.body?.address, 400);
    const servicesOffered = cleanText(req.body?.servicesOffered, 500);
    const message = cleanText(req.body?.message, 3000);

    if (!organisationName || !organisationType || !contactPerson || !email || !phone || !address || !servicesOffered || !message) {
      return res.status(400).json({ error: 'Please complete all required organisation details.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    let docMeta: {
      relativePath: string;
      originalFilename: string;
      mimeType: string;
      fileSize: number;
    } | null = null;

    if (req.file) {
      const { maxFileSizeBytes } = await getUploadLimits();
      if (req.file.size > maxFileSizeBytes) {
        return res.status(400).json({
          error: `Document exceeds ${Math.round(maxFileSizeBytes / (1024 * 1024))} MB size limit.`,
        });
      }
      const now = new Date();
      const subdir = path.join('partners', String(now.getFullYear()));
      docMeta = saveValidatedBuffer(subdir, req.file.buffer, req.file.originalname);
    }

    const [created] = await db
      .insert(partnerApplications)
      .values({
        organisationName,
        organisationType,
        contactPerson,
        email,
        phone,
        address,
        servicesOffered,
        message,
        documentPath: docMeta?.relativePath ?? null,
        documentOriginalName: docMeta?.originalFilename ?? null,
        documentMimeType: docMeta?.mimeType ?? null,
        documentSize: docMeta?.fileSize ?? null,
        status: 'pending_review',
      })
      .returning({ id: partnerApplications.id, createdAt: partnerApplications.createdAt });

    return res.status(201).json({
      success: true,
      submittedAt: created.createdAt.toISOString(),
    });
  } catch (err: any) {
    console.error('Partner application error:', err);
    return res.status(400).json({ error: err?.message || 'Failed to submit partner application.' });
  }
});

// Technical Support submission
publicRouter.post('/technical-support', async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pub_support:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Too many requests. Please wait before submitting again.' });
  }

  try {
    const reporterName = cleanText(req.body?.reporterName, 120) || null;
    const reporterEmail = cleanText(req.body?.reporterEmail, 160) || null;
    const pageUrl = cleanText(req.body?.pageUrl, 300) || null;
    const issueCategory = cleanText(req.body?.issueCategory, 100);
    const description = cleanText(req.body?.description, 3000);
    const browserInfo = cleanText(req.body?.browserInfo, 300) || null;

    if (!issueCategory || !description) {
      return res.status(400).json({ error: 'Issue category and description are required.' });
    }

    const ticketNumber = generateReferenceCode('TECH');
    const [created] = await db
      .insert(technicalSupportTickets)
      .values({
        ticketNumber,
        reporterName,
        reporterEmail,
        pageUrl,
        issueCategory,
        description,
        browserInfo,
        status: 'open',
      })
      .returning({ ticketNumber: technicalSupportTickets.ticketNumber, createdAt: technicalSupportTickets.createdAt });

    return res.status(201).json({
      ticketNumber: created.ticketNumber,
      submittedAt: created.createdAt.toISOString(),
    });
  } catch (err) {
    console.error('Technical support error:', err);
    return res.status(500).json({ error: 'Unable to submit technical support report.' });
  }
});
