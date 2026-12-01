import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { Request, Response } from 'express';
import multer from 'multer';
import ExcelJS from 'exceljs';
import { and, count, desc, eq, gte, ilike, lte, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  announcements,
  auditLogs,
  complaintAttachments,
  complaintInternalNotes,
  complaintStatusHistory,
  complaints,
  contactMessages,
  departments,
  feedback,
  notifications,
  partnerApplications,
  processingPartners,
  teamProfiles,
  technicalSupportTickets,
  wasteAttachments,
  wasteCollectionHistory,
  wasteRequests,
  websiteSettings,
} from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  ALL_ROLES,
  getClientIp,
  recordAuditLog,
  requireRoles,
  requireTeamAuth,
  TeamRequest,
  TeamRole,
} from './auth.ts';
import { dispatchConfiguredNotifications } from './notifications.ts';
import {
  checkRateLimit,
  ensureStorageDir,
  hashPassword,
  resolveSafeStoragePath,
  sanitizeFilename,
  signFileDownloadToken,
  signTeamSessionToken,
  STORAGE_ROOT,
  validateMagicBytes,
  verifyFileDownloadToken,
  verifyPassword,
} from './security.ts';
import { ensureReferenceData } from './seed.ts';

export const teamRouter = express.Router();

const resolutionUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 4 },
});

// ---------------------------------------------------------------------------
// 1. BOOTSTRAP & AUTHENTICATION ENDPOINTS
// ---------------------------------------------------------------------------

teamRouter.get('/auth/bootstrap-status', async (_req: Request, res: Response) => {
  try {
    await ensureReferenceData();
    const [{ value: adminCount }] = await db
      .select({ value: count() })
      .from(teamProfiles)
      .where(eq(teamProfiles.role, 'super_admin'));

    res.json({
      needsBootstrap: Number(adminCount) === 0,
      requiresPasscode: Boolean(process.env.INITIAL_ADMIN_PASSCODE && process.env.INITIAL_ADMIN_PASSCODE.trim().length > 0),
    });
  } catch (err) {
    console.error('Bootstrap status check failed:', err);
    res.status(500).json({ error: 'Unable to check team initialization status.' });
  }
});

// One-time atomic Super Administrator bootstrap (locks permanently once 1 super_admin exists)
teamRouter.post('/auth/bootstrap-admin', async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`bootstrap:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({
      error: `Too many setup attempts. Try again in ${limit.retryAfterSeconds} seconds.`,
    });
  }

  try {
    const requiredPasscode = process.env.INITIAL_ADMIN_PASSCODE?.trim();
    if (requiredPasscode) {
      const provided = typeof req.body?.setupPasscode === 'string' ? req.body.setupPasscode.trim() : '';
      const a = Buffer.from(provided);
      const b = Buffer.from(requiredPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(403).json({ error: 'Invalid initial administrator setup passcode.' });
      }
    }

    // Check if Google Firebase token was supplied or email+password setup
    const authHeader = req.headers.authorization;
    let firebaseUid: string | null = null;
    let email = '';
    let fullName = '';
    let passwordHash: string | null = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const idToken = authHeader.slice('Bearer '.length).trim();
      const decoded = await adminAuth.verifyIdToken(idToken);
      email = (decoded.email || '').toLowerCase().trim();
      fullName = (typeof req.body?.fullName === 'string' && req.body.fullName.trim()) || decoded.name || 'Super Administrator';
      firebaseUid = decoded.uid;
    } else {
      email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
      fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!email || !email.includes('@') || !fullName || password.length < 8) {
        return res.status(400).json({
          error: 'Please provide a valid name, email, and a strong password (minimum 8 characters).',
        });
      }
      passwordHash = hashPassword(password);
    }

    if (!email) {
      return res.status(400).json({ error: 'Valid administrator email is required.' });
    }

    const createdAdmin = await db.transaction(async (tx) => {
      const [{ value: existingSuperCount }] = await tx
        .select({ value: count() })
        .from(teamProfiles)
        .where(eq(teamProfiles.role, 'super_admin'));

      if (Number(existingSuperCount) > 0) {
        throw new Error('BOOTSTRAP_LOCKED');
      }

      const [existingEmail] = await tx
        .select()
        .from(teamProfiles)
        .where(eq(teamProfiles.email, email))
        .limit(1);

      if (existingEmail) {
        const [updated] = await tx
          .update(teamProfiles)
          .set({
            role: 'super_admin',
            fullName,
            firebaseUid: firebaseUid ?? existingEmail.firebaseUid,
            passwordHash: passwordHash ?? existingEmail.passwordHash,
            isActive: true,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(teamProfiles.id, existingEmail.id))
          .returning();
        return updated;
      }

      const [inserted] = await tx
        .insert(teamProfiles)
        .values({
          email,
          fullName,
          firebaseUid,
          passwordHash,
          role: 'super_admin',
          isActive: true,
          lastLoginAt: new Date(),
        })
        .returning();
      return inserted;
    });

    await recordAuditLog({
      actorUserId: createdAdmin.id,
      actorEmail: createdAdmin.email,
      action: 'BOOTSTRAP_SUPER_ADMIN',
      entityType: 'team_profile',
      entityId: createdAdmin.id,
      details: { method: firebaseUid ? 'google_oauth' : 'password_setup' },
      ipAddress: ip,
    });

    const sessionToken = firebaseUid
      ? null
      : signTeamSessionToken({
          uid: createdAdmin.id,
          email: createdAdmin.email,
          role: createdAdmin.role,
        });

    res.status(201).json({
      token: sessionToken,
      user: {
        id: createdAdmin.id,
        email: createdAdmin.email,
        fullName: createdAdmin.fullName,
        role: createdAdmin.role,
        isActive: createdAdmin.isActive,
      },
    });
  } catch (err: any) {
    if (err?.message === 'BOOTSTRAP_LOCKED') {
      return res.status(409).json({
        error: 'Initial Super Administrator has already been configured. Please sign in normally.',
      });
    }
    console.error('Admin bootstrap failed:', err);
    res.status(400).json({ error: err?.message || 'Unable to complete administrator setup.' });
  }
});

// Password login with server-side rate limiting
teamRouter.post('/auth/login-password', async (req: Request, res: Response) => {
  const ip = getClientIp(req);
  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const limit = checkRateLimit(`login:${ip}:${email}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({
      error: `Too many failed login attempts. Account sign-in temporarily locked for ${limit.retryAfterSeconds} seconds.`,
    });
  }

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const [profile] = await db
      .select()
      .from(teamProfiles)
      .where(eq(teamProfiles.email, email))
      .limit(1);

    if (!profile || !profile.passwordHash || !verifyPassword(password, profile.passwordHash)) {
      await recordAuditLog({
        actorEmail: email,
        action: 'LOGIN_FAILED',
        entityType: 'auth',
        details: { reason: 'invalid_credentials' },
        ipAddress: ip,
      });
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!profile.isActive) {
      return res.status(403).json({ error: 'Your team account has been deactivated.' });
    }

    await db
      .update(teamProfiles)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(teamProfiles.id, profile.id));

    const token = signTeamSessionToken({
      uid: profile.id,
      email: profile.email,
      role: profile.role,
    });

    await recordAuditLog({
      actorUserId: profile.id,
      actorEmail: profile.email,
      action: 'LOGIN_SUCCESS',
      entityType: 'auth',
      details: { method: 'password' },
      ipAddress: ip,
    });

    res.json({
      token,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
        isActive: profile.isActive,
      },
    });
  } catch (err) {
    console.error('Password login error:', err);
    res.status(500).json({ error: 'Authentication service error.' });
  }
});

// Get current authenticated team profile
teamRouter.get('/auth/me', requireTeamAuth, async (req: TeamRequest, res: Response) => {
  await db
    .update(teamProfiles)
    .set({ lastLoginAt: new Date() })
    .where(eq(teamProfiles.id, req.teamUser!.id));

  res.json({ user: req.teamUser });
});

// Change or set password for current authenticated user
teamRouter.post('/auth/change-password', requireTeamAuth, async (req: TeamRequest, res: Response) => {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }

  try {
    const [profile] = await db
      .select()
      .from(teamProfiles)
      .where(eq(teamProfiles.id, req.teamUser!.id))
      .limit(1);

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    if (profile.passwordHash && !verifyPassword(currentPassword, profile.passwordHash)) {
      return res.status(403).json({ error: 'Current password is incorrect.' });
    }

    await db
      .update(teamProfiles)
      .set({
        passwordHash: hashPassword(newPassword),
        updatedAt: new Date(),
      })
      .where(eq(teamProfiles.id, profile.id));

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'PASSWORD_CHANGED',
      entityType: 'team_profile',
      entityId: profile.id,
      ipAddress: getClientIp(req),
    });

    res.json({ success: true });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Unable to update password.' });
  }
});

// ---------------------------------------------------------------------------
// 2. PRIVATE SIGNED FILE DOWNLOAD ENDPOINT
// ---------------------------------------------------------------------------

teamRouter.get('/attachments/:kind/:id/signed-url', requireTeamAuth, async (req: TeamRequest, res: Response) => {
  const kind = req.params.kind as 'complaint' | 'waste' | 'partner';
  const id = Number(req.params.id);
  const disposition = req.query.disposition === 'inline' ? 'inline' : 'attachment';

  if (!['complaint', 'waste', 'partner'].includes(kind) || !Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid attachment reference.' });
  }

  const token = signFileDownloadToken({
    kind,
    attachmentId: id,
    userId: req.teamUser!.id,
    disposition,
  });

  res.json({
    url: `/api/team/files/download?token=${encodeURIComponent(token)}`,
    expiresInSeconds: 300,
  });
});

// Streams file only with valid short-lived HMAC token
teamRouter.get('/files/download', async (req: Request, res: Response) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const payload = verifyFileDownloadToken(token);
  if (!payload) {
    return res.status(403).json({ error: 'Download link is invalid or expired.' });
  }

  try {
    let storagePath: string | null = null;
    let filename = 'attachment';
    let mimeType = 'application/octet-stream';

    if (payload.kind === 'complaint') {
      const [att] = await db
        .select()
        .from(complaintAttachments)
        .where(eq(complaintAttachments.id, payload.attachmentId))
        .limit(1);
      if (att) {
        storagePath = att.storagePath;
        filename = att.originalFilename;
        mimeType = att.mimeType;
      }
    } else if (payload.kind === 'waste') {
      const [att] = await db
        .select()
        .from(wasteAttachments)
        .where(eq(wasteAttachments.id, payload.attachmentId))
        .limit(1);
      if (att) {
        storagePath = att.storagePath;
        filename = att.originalFilename;
        mimeType = att.mimeType;
      }
    } else if (payload.kind === 'partner') {
      const [app] = await db
        .select()
        .from(partnerApplications)
        .where(eq(partnerApplications.id, payload.attachmentId))
        .limit(1);
      if (app && app.documentPath) {
        storagePath = app.documentPath;
        filename = app.documentOriginalName || 'document';
        mimeType = app.documentMimeType || 'application/pdf';
      }
    }

    if (!storagePath) {
      return res.status(404).json({ error: 'Attachment record not found.' });
    }

    const fullPath = resolveSafeStoragePath(storagePath);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Stored file missing on disk.' });
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Disposition',
      `${payload.disposition}; filename="${sanitizeFilename(filename)}"`,
    );
    fs.createReadStream(fullPath).pipe(res);
  } catch (err) {
    console.error('File download error:', err);
    res.status(500).json({ error: 'Failed to stream private attachment.' });
  }
});

// ---------------------------------------------------------------------------
// 3. TEAM OVERVIEW DASHBOARD (REAL DATABASE COUNTS)
// ---------------------------------------------------------------------------

teamRouter.get('/overview', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  try {
    const allComplaints = await db
      .select({
        id: complaints.id,
        status: complaints.status,
        category: complaints.category,
        latitude: complaints.latitude,
        longitude: complaints.longitude,
        locality: complaints.locality,
        city: complaints.city,
        complaintNumber: complaints.complaintNumber,
        problemType: complaints.problemType,
      })
      .from(complaints);

    const allWaste = await db
      .select({
        id: wasteRequests.id,
        status: wasteRequests.status,
        category: wasteRequests.category,
        latitude: wasteRequests.latitude,
        longitude: wasteRequests.longitude,
        locality: wasteRequests.locality,
        city: wasteRequests.city,
        requestNumber: wasteRequests.requestNumber,
        wasteType: wasteRequests.wasteType,
      })
      .from(wasteRequests);

    const [{ value: openContacts }] = await db
      .select({ value: count() })
      .from(contactMessages)
      .where(eq(contactMessages.status, 'new'));

    const [{ value: pendingPartners }] = await db
      .select({ value: count() })
      .from(partnerApplications)
      .where(eq(partnerApplications.status, 'pending_review'));

    const [{ value: unreadFeedback }] = await db
      .select({ value: count() })
      .from(feedback)
      .where(eq(feedback.status, 'new'));

    const recentLogs = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(12);

    const complaintCounts = {
      total: allComplaints.length,
      received: allComplaints.filter((c) => c.status === 'received').length,
      under_verification: allComplaints.filter((c) => c.status === 'under_verification').length,
      verified: allComplaints.filter((c) => c.status === 'verified').length,
      forwarded: allComplaints.filter((c) => c.status === 'forwarded').length,
      action_in_progress: allComplaints.filter((c) => c.status === 'action_in_progress').length,
      solved: allComplaints.filter((c) => c.status === 'solved').length,
      rejected: allComplaints.filter((c) => c.status === 'rejected').length,
      reopened: allComplaints.filter((c) => c.status === 'reopened').length,
    };

    const wasteCounts = {
      total: allWaste.length,
      pending: allWaste.filter((w) => ['received', 'under_review'].includes(w.status)).length,
      scheduled: allWaste.filter((w) => ['verified', 'partner_assigned', 'collection_scheduled'].includes(w.status)).length,
      completed: allWaste.filter((w) => w.status === 'completed').length,
      rejected: allWaste.filter((w) => w.status === 'rejected').length,
    };

    const mapMarkers = [
      ...allComplaints
        .filter((c) => c.latitude !== null && c.longitude !== null)
        .map((c) => ({
          kind: 'complaint' as const,
          id: c.id,
          ref: c.complaintNumber,
          category: c.category,
          title: c.problemType,
          status: c.status,
          locality: `${c.locality}, ${c.city}`,
          latitude: c.latitude!,
          longitude: c.longitude!,
        })),
      ...allWaste
        .filter((w) => w.latitude !== null && w.longitude !== null)
        .map((w) => ({
          kind: 'waste' as const,
          id: w.id,
          ref: w.requestNumber,
          category: w.category,
          title: w.wasteType,
          status: w.status,
          locality: `${w.locality}, ${w.city}`,
          latitude: w.latitude!,
          longitude: w.longitude!,
        })),
    ];

    res.json({
      complaintCounts,
      wasteCounts,
      inboxCounts: {
        openContacts: Number(openContacts),
        pendingPartners: Number(pendingPartners),
        unreadFeedback: Number(unreadFeedback),
      },
      mapMarkers,
      recentLogs,
    });
  } catch (err) {
    console.error('Overview error:', err);
    res.status(500).json({ error: 'Unable to load dashboard statistics.' });
  }
});

// ---------------------------------------------------------------------------
// 4. COMPLAINTS MANAGEMENT
// ---------------------------------------------------------------------------

teamRouter.get('/complaints', requireTeamAuth, async (req: TeamRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 15));
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const locality = typeof req.query.locality === 'string' ? req.query.locality.trim() : '';
    const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : '';
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : '';
    const hasAttachments = typeof req.query.hasAttachments === 'string' ? req.query.hasAttachments : '';

    const filters = [];
    if (category) filters.push(eq(complaints.category, category));
    if (status) filters.push(eq(complaints.status, status));
    if (locality) filters.push(ilike(complaints.locality, `%${locality}%`));
    if (departmentId && Number.isInteger(departmentId)) {
      filters.push(eq(complaints.assignedDepartmentId, departmentId));
    }
    if (dateFrom) {
      const d = new Date(dateFrom);
      if (!isNaN(d.getTime())) filters.push(gte(complaints.createdAt, d));
    }
    if (dateTo) {
      const d = new Date(dateTo);
      if (!isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        filters.push(lte(complaints.createdAt, d));
      }
    }
    if (q) {
      filters.push(
        or(
          ilike(complaints.complaintNumber, `%${q}%`),
          ilike(complaints.problemType, `%${q}%`),
          ilike(complaints.description, `%${q}%`),
          ilike(complaints.locality, `%${q}%`),
          ilike(complaints.city, `%${q}%`),
        ),
      );
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;

    const rows = await db
      .select({
        id: complaints.id,
        complaintNumber: complaints.complaintNumber,
        category: complaints.category,
        problemType: complaints.problemType,
        locality: complaints.locality,
        city: complaints.city,
        state: complaints.state,
        status: complaints.status,
        assignedDepartmentId: complaints.assignedDepartmentId,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
      })
      .from(complaints)
      .where(whereClause)
      .orderBy(desc(complaints.createdAt));

    const allDepts = await db.select().from(departments);
    const deptMap = new Map(allDepts.map((d) => [d.id, d]));

    const allAtts = await db
      .select({ complaintId: complaintAttachments.complaintId })
      .from(complaintAttachments);
    const attCountMap = new Map<number, number>();
    for (const a of allAtts) {
      attCountMap.set(a.complaintId, (attCountMap.get(a.complaintId) || 0) + 1);
    }

    let enriched = rows.map((r) => ({
      ...r,
      attachmentCount: attCountMap.get(r.id) || 0,
      departmentName: r.assignedDepartmentId ? deptMap.get(r.assignedDepartmentId)?.name || null : null,
    }));

    if (hasAttachments === 'yes') {
      enriched = enriched.filter((r) => r.attachmentCount > 0);
    } else if (hasAttachments === 'no') {
      enriched = enriched.filter((r) => r.attachmentCount === 0);
    }

    const total = enriched.length;
    const paged = enriched.slice((page - 1) * pageSize, page * pageSize);

    res.json({
      items: paged,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    console.error('List complaints error:', err);
    res.status(500).json({ error: 'Unable to load complaints.' });
  }
});

teamRouter.get('/complaints/:id', requireTeamAuth, async (req: TeamRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid complaint ID.' });
  }

  try {
    const [complaint] = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const attachments = await db
      .select({
        id: complaintAttachments.id,
        originalFilename: complaintAttachments.originalFilename,
        mimeType: complaintAttachments.mimeType,
        fileSize: complaintAttachments.fileSize,
        fileRole: complaintAttachments.fileRole,
        createdAt: complaintAttachments.createdAt,
      })
      .from(complaintAttachments)
      .where(eq(complaintAttachments.complaintId, id))
      .orderBy(desc(complaintAttachments.createdAt));

    const history = await db
      .select()
      .from(complaintStatusHistory)
      .where(eq(complaintStatusHistory.complaintId, id))
      .orderBy(desc(complaintStatusHistory.createdAt));

    const notes = await db
      .select()
      .from(complaintInternalNotes)
      .where(eq(complaintInternalNotes.complaintId, id))
      .orderBy(desc(complaintInternalNotes.createdAt));

    const members = await db
      .select({ id: teamProfiles.id, fullName: teamProfiles.fullName, email: teamProfiles.email, role: teamProfiles.role })
      .from(teamProfiles);
    const memberMap = new Map(members.map((m) => [m.id, m]));

    const [department] = complaint.assignedDepartmentId
      ? await db.select().from(departments).where(eq(departments.id, complaint.assignedDepartmentId)).limit(1)
      : [null];

    res.json({
      complaint,
      department: department || null,
      resolvedBy: complaint.resolvedByUserId ? memberMap.get(complaint.resolvedByUserId) || null : null,
      attachments,
      statusHistory: history.map((h) => ({
        ...h,
        actingUserName: h.actingUserId ? memberMap.get(h.actingUserId)?.fullName || 'Team Member' : 'System',
      })),
      internalNotes: notes.map((n) => ({
        ...n,
        authorName: memberMap.get(n.authorUserId)?.fullName || 'Team Member',
        authorRole: memberMap.get(n.authorUserId)?.role || '',
      })),
    });
  } catch (err) {
    console.error('Complaint detail error:', err);
    res.status(500).json({ error: 'Unable to load complaint details.' });
  }
});

teamRouter.patch(
  '/complaints/:id/assign',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'complaint_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const departmentId = Number(req.body?.departmentId);
    if (!Number.isInteger(id) || !Number.isInteger(departmentId)) {
      return res.status(400).json({ error: 'Valid complaint and department IDs are required.' });
    }

    try {
      const [complaint] = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
      const [dept] = await db.select().from(departments).where(eq(departments.id, departmentId)).limit(1);
      if (!complaint || !dept) {
        return res.status(404).json({ error: 'Complaint or department not found.' });
      }

      await db
        .update(complaints)
        .set({ assignedDepartmentId: dept.id, updatedAt: new Date() })
        .where(eq(complaints.id, id));

      await db.insert(complaintStatusHistory).values({
        complaintId: id,
        previousStatus: complaint.status,
        newStatus: complaint.status,
        actingUserId: req.teamUser!.id,
        publicSafeMessage: `Assigned to internal desk: ${dept.name}`,
        internalNote: `Assigned to ${dept.name} (${dept.code}).`,
      });

      await recordAuditLog({
        actorUserId: req.teamUser!.id,
        actorEmail: req.teamUser!.email,
        action: 'ASSIGN_DEPARTMENT',
        entityType: 'complaint',
        entityId: complaint.complaintNumber,
        details: { departmentId: dept.id, departmentName: dept.name },
        ipAddress: getClientIp(req),
      });

      res.json({ success: true });
    } catch (err) {
      console.error('Assign department error:', err);
      res.status(500).json({ error: 'Unable to assign department.' });
    }
  },
);

teamRouter.post(
  '/complaints/:id/notes',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'complaint_manager', 'waste_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    if (!Number.isInteger(id) || !note) {
      return res.status(400).json({ error: 'Internal note text cannot be empty.' });
    }

    try {
      const [complaint] = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
      if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

      const [created] = await db
        .insert(complaintInternalNotes)
        .values({
          complaintId: id,
          authorUserId: req.teamUser!.id,
          note: note.slice(0, 3000),
        })
        .returning();

      await recordAuditLog({
        actorUserId: req.teamUser!.id,
        actorEmail: req.teamUser!.email,
        action: 'ADD_INTERNAL_NOTE',
        entityType: 'complaint',
        entityId: complaint.complaintNumber,
        ipAddress: getClientIp(req),
      });

      res.status(201).json({ note: created });
    } catch (err) {
      console.error('Add internal note error:', err);
      res.status(500).json({ error: 'Unable to save internal note.' });
    }
  },
);

const VALID_COMPLAINT_STATUSES = [
  'received',
  'under_verification',
  'verified',
  'forwarded',
  'action_in_progress',
  'rejected',
  'reopened',
];

teamRouter.post(
  '/complaints/:id/status',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'complaint_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const newStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    const internalNote = typeof req.body?.internalNote === 'string' ? req.body.internalNote.trim() : '';
    const rejectionReason = typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason.trim() : '';

    if (!Number.isInteger(id) || !VALID_COMPLAINT_STATUSES.includes(newStatus)) {
      return res.status(400).json({ error: 'Invalid status transition. Use the Mark as Solved workflow for closing as solved.' });
    }
    if (newStatus === 'rejected' && !rejectionReason) {
      return res.status(400).json({ error: 'A clear rejection reason is required when rejecting a complaint.' });
    }

    try {
      const [complaint] = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
      if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

      await db
        .update(complaints)
        .set({
          status: newStatus,
          rejectionReason: newStatus === 'rejected' ? rejectionReason : complaint.rejectionReason,
          updatedAt: new Date(),
        })
        .where(eq(complaints.id, id));

      await db.insert(complaintStatusHistory).values({
        complaintId: id,
        previousStatus: complaint.status,
        newStatus,
        actingUserId: req.teamUser!.id,
        publicSafeMessage: `Status updated from ${complaint.status} to ${newStatus}.`,
        internalNote: internalNote || rejectionReason || null,
      });

      await recordAuditLog({
        actorUserId: req.teamUser!.id,
        actorEmail: req.teamUser!.email,
        action: 'UPDATE_COMPLAINT_STATUS',
        entityType: 'complaint',
        entityId: complaint.complaintNumber,
        details: { previousStatus: complaint.status, newStatus },
        ipAddress: getClientIp(req),
      });

      dispatchConfiguredNotifications({
        notificationType: 'team_action_recorded',
        recipientEmail: complaint.citizenEmail,
        recipientPhone: complaint.citizenPhone,
        subject: `PUBLIC SETU Update on ${complaint.complaintNumber}`,
        textBody: `An authorised team action has been recorded for your submission (${complaint.complaintNumber}). Current status: ${newStatus}.`,
        relatedEntityType: 'complaint',
        relatedEntityId: complaint.id,
      }).catch(() => {});

      res.json({ success: true });
    } catch (err) {
      console.error('Status update error:', err);
      res.status(500).json({ error: 'Failed to update complaint status.' });
    }
  },
);

teamRouter.post(
  '/complaints/:id/solve',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'complaint_manager']),
  resolutionUpload.array('resolutionFiles', 4),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const resolutionDescription =
      typeof req.body?.resolutionDescription === 'string' ? req.body.resolutionDescription.trim() : '';
    const resolutionDateStr =
      typeof req.body?.resolutionDate === 'string' ? req.body.resolutionDate.trim() : '';
    const confirmed = req.body?.confirmed === 'true' || req.body?.confirmed === true;

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid complaint ID.' });
    }
    if (!confirmed) {
      return res.status(400).json({ error: 'Explicit confirmation is required before marking a complaint as solved.' });
    }
    if (!resolutionDescription || resolutionDescription.length < 10) {
      return res.status(400).json({ error: 'Please provide verified resolution details (at least 10 characters).' });
    }
    const parsedDate = resolutionDateStr ? new Date(resolutionDateStr) : new Date();
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: 'Invalid resolution date.' });
    }

    try {
      const [complaint] = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
      if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

      const files = (req.files as Express.Multer.File[]) || [];
      const savedResolutionFiles: Array<{
        relativePath: string;
        originalFilename: string;
        mimeType: string;
        fileSize: number;
      }> = [];

      const subdir = path.join('resolutions', String(new Date().getFullYear()));
      for (const file of files) {
        const validated = validateMagicBytes(file.buffer, file.originalname);
        if (!validated) {
          return res.status(400).json({
            error: `Invalid resolution attachment "${sanitizeFilename(file.originalname)}". Only JPG, PNG, or PDF allowed.`,
          });
        }
        const dir = ensureStorageDir(subdir);
        const diskFilename = `${crypto.randomUUID()}${validated.extension}`;
        const fullPath = path.join(dir, diskFilename);
        fs.writeFileSync(fullPath, file.buffer);
        savedResolutionFiles.push({
          relativePath: path.relative(STORAGE_ROOT, fullPath),
          originalFilename: sanitizeFilename(file.originalname),
          mimeType: validated.detectedMime,
          fileSize: file.buffer.length,
        });
      }

      await db.transaction(async (tx) => {
        await tx
          .update(complaints)
          .set({
            status: 'solved',
            resolutionDescription,
            resolutionDate: parsedDate,
            resolvedByUserId: req.teamUser!.id,
            updatedAt: new Date(),
          })
          .where(eq(complaints.id, id));

        if (savedResolutionFiles.length > 0) {
          await tx.insert(complaintAttachments).values(
            savedResolutionFiles.map((sf) => ({
              complaintId: id,
              storagePath: sf.relativePath,
              originalFilename: sf.originalFilename,
              mimeType: sf.mimeType,
              fileSize: sf.fileSize,
              fileRole: 'resolution',
              uploadedByUserId: req.teamUser!.id,
            })),
          );
        }

        await tx.insert(complaintStatusHistory).values({
          complaintId: id,
          previousStatus: complaint.status,
          newStatus: 'solved',
          actingUserId: req.teamUser!.id,
          publicSafeMessage: 'Verified resolution recorded and complaint marked as solved.',
          internalNote: resolutionDescription,
        });
      });

      await recordAuditLog({
        actorUserId: req.teamUser!.id,
        actorEmail: req.teamUser!.email,
        action: 'MARK_COMPLAINT_SOLVED',
        entityType: 'complaint',
        entityId: complaint.complaintNumber,
        details: { resolutionDate: parsedDate.toISOString(), attachmentCount: savedResolutionFiles.length },
        ipAddress: getClientIp(req),
      });

      res.json({ success: true });
    } catch (err) {
      console.error('Mark solved error:', err);
      res.status(500).json({ error: 'Unable to record verified resolution.' });
    }
  },
);

// ---------------------------------------------------------------------------
// 5. WASTE REQUEST MANAGEMENT
// ---------------------------------------------------------------------------

const VALID_WASTE_STATUSES = [
  'received',
  'under_review',
  'verified',
  'partner_assigned',
  'collection_scheduled',
  'collected',
  'processing',
  'completed',
  'rejected',
];

teamRouter.get('/waste-requests', requireTeamAuth, async (req: TeamRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 15));
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const filters = [];
    if (category) filters.push(eq(wasteRequests.category, category));
    if (status) filters.push(eq(wasteRequests.status, status));
    if (q) {
      filters.push(
        or(
          ilike(wasteRequests.requestNumber, `%${q}%`),
          ilike(wasteRequests.wasteType, `%${q}%`),
          ilike(wasteRequests.locality, `%${q}%`),
          ilike(wasteRequests.city, `%${q}%`),
        ),
      );
    }

    const rows = await db
      .select()
      .from(wasteRequests)
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(desc(wasteRequests.createdAt));

    const partners = await db.select().from(processingPartners);
    const partnerMap = new Map(partners.map((p) => [p.id, p]));

    const enriched = rows.map((r) => ({
      ...r,
      partnerName: r.assignedPartnerId ? partnerMap.get(r.assignedPartnerId)?.name || null : null,
    }));

    const total = enriched.length;
    const paged = enriched.slice((page - 1) * pageSize, page * pageSize);

    res.json({
      items: paged,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    console.error('List waste requests error:', err);
    res.status(500).json({ error: 'Unable to load waste requests.' });
  }
});

teamRouter.get('/waste-requests/:id', requireTeamAuth, async (req: TeamRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid waste request ID.' });
  }

  try {
    const [requestRow] = await db.select().from(wasteRequests).where(eq(wasteRequests.id, id)).limit(1);
    if (!requestRow) return res.status(404).json({ error: 'Waste request not found.' });

    const attachments = await db
      .select({
        id: wasteAttachments.id,
        originalFilename: wasteAttachments.originalFilename,
        mimeType: wasteAttachments.mimeType,
        fileSize: wasteAttachments.fileSize,
        createdAt: wasteAttachments.createdAt,
      })
      .from(wasteAttachments)
      .where(eq(wasteAttachments.wasteRequestId, id));

    const history = await db
      .select()
      .from(wasteCollectionHistory)
      .where(eq(wasteCollectionHistory.wasteRequestId, id))
      .orderBy(desc(wasteCollectionHistory.createdAt));

    const [partner] = requestRow.assignedPartnerId
      ? await db.select().from(processingPartners).where(eq(processingPartners.id, requestRow.assignedPartnerId)).limit(1)
      : [null];

    res.json({
      request: requestRow,
      partner: partner || null,
      attachments,
      history,
    });
  } catch (err) {
    console.error('Waste request detail error:', err);
    res.status(500).json({ error: 'Unable to load waste request details.' });
  }
});

teamRouter.post(
  '/waste-requests/:id/action',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'waste_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const newStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    const assignedPartnerId = req.body?.assignedPartnerId ? Number(req.body.assignedPartnerId) : null;
    const scheduledCollectionDate =
      typeof req.body?.scheduledCollectionDate === 'string' ? req.body.scheduledCollectionDate.trim() : null;
    const processingMethod = typeof req.body?.processingMethod === 'string' ? req.body.processingMethod.trim() : null;
    const rejectionReason = typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason.trim() : null;
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : null;

    if (!Number.isInteger(id) || !VALID_WASTE_STATUSES.includes(newStatus)) {
      return res.status(400).json({ error: 'Invalid waste request status.' });
    }
    if (newStatus === 'rejected' && !rejectionReason) {
      return res.status(400).json({ error: 'Rejection reason is required for unsuitable waste requests.' });
    }
    if (['partner_assigned', 'collection_scheduled', 'collected', 'processing', 'completed'].includes(newStatus) && !assignedPartnerId) {
      return res.status(400).json({ error: 'An authorised processing partner must be assigned first.' });
    }

    try {
      const [existing] = await db.select().from(wasteRequests).where(eq(wasteRequests.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: 'Waste request not found.' });

      const effectivePartnerId = assignedPartnerId || existing.assignedPartnerId || null;
      const now = new Date();

      await db.transaction(async (tx) => {
        await tx
          .update(wasteRequests)
          .set({
            status: newStatus,
            assignedPartnerId: effectivePartnerId,
            scheduledCollectionDate: scheduledCollectionDate ?? existing.scheduledCollectionDate,
            processingMethod: processingMethod ?? existing.processingMethod,
            rejectionReason: newStatus === 'rejected' ? rejectionReason : existing.rejectionReason,
            collectedAt: newStatus === 'collected' ? now : existing.collectedAt,
            processedAt: newStatus === 'processing' ? now : existing.processedAt,
            completedAt: newStatus === 'completed' ? now : existing.completedAt,
            updatedAt: now,
          })
          .where(eq(wasteRequests.id, id));

        await tx.insert(wasteCollectionHistory).values({
          wasteRequestId: id,
          previousStatus: existing.status,
          newStatus,
          actingUserId: req.teamUser!.id,
          partnerId: effectivePartnerId,
          notes: notes || rejectionReason || `Updated waste request status to ${newStatus}.`,
        });
      });

      await recordAuditLog({
        actorUserId: req.teamUser!.id,
        actorEmail: req.teamUser!.email,
        action: 'UPDATE_WASTE_REQUEST',
        entityType: 'waste_request',
        entityId: existing.requestNumber,
        details: { previousStatus: existing.status, newStatus, effectivePartnerId },
        ipAddress: getClientIp(req),
      });

      if (newStatus === 'collection_scheduled') {
        dispatchConfiguredNotifications({
          notificationType: 'collection_scheduled',
          recipientEmail: existing.citizenEmail,
          recipientPhone: existing.citizenPhone,
          subject: `PUBLIC SETU Waste Collection Scheduled: ${existing.requestNumber}`,
          textBody: `Collection has been scheduled for your waste registration (${existing.requestNumber}) on ${scheduledCollectionDate || 'the confirmed date'}.`,
          relatedEntityType: 'waste_request',
          relatedEntityId: existing.id,
        }).catch(() => {});
      }

      res.json({ success: true });
    } catch (err) {
      console.error('Waste action error:', err);
      res.status(500).json({ error: 'Failed to update waste request.' });
    }
  },
);

// ---------------------------------------------------------------------------
// 6. CONTACT MESSAGES, FEEDBACK, PARTNER APPLICATIONS, SUPPORT TICKETS
// ---------------------------------------------------------------------------

teamRouter.get('/contact-messages', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
  res.json({ items: rows });
});

teamRouter.patch(
  '/contact-messages/:id',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'complaint_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : 'reviewed';
    const internalNote = typeof req.body?.internalNote === 'string' ? req.body.internalNote.trim() : null;
    await db
      .update(contactMessages)
      .set({ status, internalNote, handledByUserId: req.teamUser!.id, updatedAt: new Date() })
      .where(eq(contactMessages.id, id));
    res.json({ success: true });
  },
);

teamRouter.get('/feedback', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(feedback).orderBy(desc(feedback.createdAt));
  res.json({ items: rows });
});

teamRouter.patch(
  '/feedback/:id',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'complaint_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : 'reviewed';
    const teamNotes = typeof req.body?.teamNotes === 'string' ? req.body.teamNotes.trim() : null;
    await db.update(feedback).set({ status, teamNotes }).where(eq(feedback.id, id));
    res.json({ success: true });
  },
);

teamRouter.get('/partner-applications', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(partnerApplications).orderBy(desc(partnerApplications.createdAt));
  res.json({ items: rows });
});

teamRouter.post(
  '/partner-applications/:id/review',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'waste_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const status = typeof req.body?.status === 'string' ? req.body.status : '';
    const reviewNotes = typeof req.body?.reviewNotes === 'string' ? req.body.reviewNotes.trim() : '';
    const promoteToPartner = req.body?.promoteToPartner === true;

    if (!['under_review', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid review decision.' });
    }

    const [app] = await db.select().from(partnerApplications).where(eq(partnerApplications.id, id)).limit(1);
    if (!app) return res.status(404).json({ error: 'Partner application not found.' });

    await db.transaction(async (tx) => {
      await tx
        .update(partnerApplications)
        .set({
          status,
          reviewNotes,
          reviewedByUserId: req.teamUser!.id,
          updatedAt: new Date(),
        })
        .where(eq(partnerApplications.id, id));

      if (status === 'approved' && promoteToPartner) {
        await tx.insert(processingPartners).values({
          name: app.organisationName,
          organisationType: app.organisationType,
          contactPerson: app.contactPerson,
          email: app.email,
          phone: app.phone,
          address: app.address,
          city: app.address.split(',').slice(-1)[0]?.trim() || 'Verified Region',
          servicesSupported: 'both',
          isVerified: true,
          isActive: true,
        });
      }
    });

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'REVIEW_PARTNER_APPLICATION',
      entityType: 'partner_application',
      entityId: id,
      details: { status, promoteToPartner },
      ipAddress: getClientIp(req),
    });

    res.json({ success: true });
  },
);

teamRouter.get('/technical-support', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(technicalSupportTickets).orderBy(desc(technicalSupportTickets.createdAt));
  res.json({ items: rows });
});

teamRouter.patch(
  '/technical-support/:id',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const status = typeof req.body?.status === 'string' ? req.body.status : 'resolved';
    const teamNotes = typeof req.body?.teamNotes === 'string' ? req.body.teamNotes : null;
    await db
      .update(technicalSupportTickets)
      .set({ status, teamNotes })
      .where(eq(technicalSupportTickets.id, id));
    res.json({ success: true });
  },
);

// ---------------------------------------------------------------------------
// 7. ANNOUNCEMENTS, DEPARTMENTS, PROCESSING PARTNERS, TEAM, SETTINGS, LOGS
// ---------------------------------------------------------------------------

teamRouter.get('/announcements', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(announcements).orderBy(desc(announcements.createdAt));
  res.json({ items: rows });
});

teamRouter.post(
  '/announcements',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'complaint_manager']),
  async (req: TeamRequest, res: Response) => {
    const { titleEn, titleHi, summaryEn, summaryHi, bodyEn, bodyHi, category, isPublished } = req.body || {};
    if (!titleEn || !summaryEn || !bodyEn) {
      return res.status(400).json({ error: 'English title, summary, and body are required.' });
    }
    const publishFlag = Boolean(isPublished);
    const [created] = await db
      .insert(announcements)
      .values({
        titleEn: String(titleEn).trim(),
        titleHi: String(titleHi || titleEn).trim(),
        summaryEn: String(summaryEn).trim(),
        summaryHi: String(summaryHi || summaryEn).trim(),
        bodyEn: String(bodyEn).trim(),
        bodyHi: String(bodyHi || bodyEn).trim(),
        category: String(category || 'general'),
        isPublished: publishFlag,
        publishedAt: publishFlag ? new Date() : null,
        authorUserId: req.teamUser!.id,
      })
      .returning();

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'CREATE_ANNOUNCEMENT',
      entityType: 'announcement',
      entityId: created.id,
      details: { isPublished: publishFlag },
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ item: created });
  },
);

teamRouter.patch(
  '/announcements/:id',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'complaint_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const [existing] = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Announcement not found.' });

    const nextPublished =
      req.body?.isPublished !== undefined ? Boolean(req.body.isPublished) : existing.isPublished;

    const [updated] = await db
      .update(announcements)
      .set({
        titleEn: req.body?.titleEn ?? existing.titleEn,
        titleHi: req.body?.titleHi ?? existing.titleHi,
        summaryEn: req.body?.summaryEn ?? existing.summaryEn,
        summaryHi: req.body?.summaryHi ?? existing.summaryHi,
        bodyEn: req.body?.bodyEn ?? existing.bodyEn,
        bodyHi: req.body?.bodyHi ?? existing.bodyHi,
        category: req.body?.category ?? existing.category,
        isPublished: nextPublished,
        publishedAt: nextPublished ? existing.publishedAt || new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(announcements.id, id))
      .returning();

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: nextPublished ? 'PUBLISH_ANNOUNCEMENT' : 'UPDATE_ANNOUNCEMENT',
      entityType: 'announcement',
      entityId: id,
      ipAddress: getClientIp(req),
    });

    res.json({ item: updated });
  },
);

teamRouter.delete(
  '/announcements/:id',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    await db.delete(announcements).where(eq(announcements.id, id));
    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'DELETE_ANNOUNCEMENT',
      entityType: 'announcement',
      entityId: id,
      ipAddress: getClientIp(req),
    });
    res.json({ success: true });
  },
);

teamRouter.get('/departments', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(departments).orderBy(departments.id);
  res.json({ items: rows });
});

teamRouter.post(
  '/departments',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin']),
  async (req: TeamRequest, res: Response) => {
    const { name, code, categoryScope, contactEmail, contactPhone, description, isExternalPending } = req.body || {};
    if (!name || !code) return res.status(400).json({ error: 'Department name and code are required.' });

    const [created] = await db
      .insert(departments)
      .values({
        name: String(name).trim(),
        code: String(code).trim().toUpperCase(),
        categoryScope: String(categoryScope || 'general'),
        contactEmail: contactEmail ? String(contactEmail).trim() : null,
        contactPhone: contactPhone ? String(contactPhone).trim() : null,
        description: description ? String(description).trim() : null,
        isExternalPending: isExternalPending !== false,
      })
      .returning();

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'CREATE_DEPARTMENT',
      entityType: 'department',
      entityId: created.id,
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ item: created });
  },
);

teamRouter.patch(
  '/departments/:id',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const [existing] = await db.select().from(departments).where(eq(departments.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Department not found.' });

    const [updated] = await db
      .update(departments)
      .set({
        name: req.body?.name ?? existing.name,
        categoryScope: req.body?.categoryScope ?? existing.categoryScope,
        contactEmail: req.body?.contactEmail ?? existing.contactEmail,
        contactPhone: req.body?.contactPhone ?? existing.contactPhone,
        description: req.body?.description ?? existing.description,
        isExternalPending:
          req.body?.isExternalPending !== undefined ? Boolean(req.body.isExternalPending) : existing.isExternalPending,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : existing.isActive,
        updatedAt: new Date(),
      })
      .where(eq(departments.id, id))
      .returning();
    res.json({ item: updated });
  },
);

teamRouter.get('/processing-partners', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(processingPartners).orderBy(processingPartners.id);
  res.json({ items: rows });
});

teamRouter.post(
  '/processing-partners',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'waste_manager']),
  async (req: TeamRequest, res: Response) => {
    const {
      name,
      organisationType,
      contactPerson,
      email,
      phone,
      address,
      city,
      latitude,
      longitude,
      servicesSupported,
      isVerified,
    } = req.body || {};

    if (!name || !organisationType || !contactPerson || !email || !phone || !address || !city) {
      return res.status(400).json({ error: 'All partner contact and address fields are required.' });
    }

    const [created] = await db
      .insert(processingPartners)
      .values({
        name: String(name).trim(),
        organisationType: String(organisationType).trim(),
        contactPerson: String(contactPerson).trim(),
        email: String(email).trim(),
        phone: String(phone).trim(),
        address: String(address).trim(),
        city: String(city).trim(),
        latitude: latitude !== undefined && latitude !== '' ? Number(latitude) : null,
        longitude: longitude !== undefined && longitude !== '' ? Number(longitude) : null,
        servicesSupported: String(servicesSupported || 'both'),
        isVerified: Boolean(isVerified),
      })
      .returning();

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'CREATE_PROCESSING_PARTNER',
      entityType: 'processing_partner',
      entityId: created.id,
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ item: created });
  },
);

teamRouter.patch(
  '/processing-partners/:id',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin', 'waste_manager']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const [existing] = await db.select().from(processingPartners).where(eq(processingPartners.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Processing partner not found.' });

    const [updated] = await db
      .update(processingPartners)
      .set({
        isVerified: req.body?.isVerified !== undefined ? Boolean(req.body.isVerified) : existing.isVerified,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : existing.isActive,
        servicesSupported: req.body?.servicesSupported ?? existing.servicesSupported,
        updatedAt: new Date(),
      })
      .where(eq(processingPartners.id, id))
      .returning();
    res.json({ item: updated });
  },
);

// Team management (Super Admin & Admin)
teamRouter.get(
  '/members',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin']),
  async (_req: TeamRequest, res: Response) => {
    const rows = await db
      .select({
        id: teamProfiles.id,
        email: teamProfiles.email,
        fullName: teamProfiles.fullName,
        role: teamProfiles.role,
        isActive: teamProfiles.isActive,
        hasPassword: teamProfiles.passwordHash,
        lastLoginAt: teamProfiles.lastLoginAt,
        createdAt: teamProfiles.createdAt,
      })
      .from(teamProfiles)
      .orderBy(teamProfiles.id);

    res.json({
      items: rows.map((r) => ({
        ...r,
        hasPassword: Boolean(r.hasPassword),
      })),
    });
  },
);

teamRouter.post(
  '/members',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin']),
  async (req: TeamRequest, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const role = typeof req.body?.role === 'string' ? req.body.role.trim() : 'read_only_staff';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !email.includes('@') || !fullName) {
      return res.status(400).json({ error: 'Valid email and full name are required.' });
    }
    if (!ALL_ROLES.includes(role as TeamRole)) {
      return res.status(400).json({ error: 'Invalid team role.' });
    }
    if (role === 'super_admin' && req.teamUser!.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only a Super Administrator can create another Super Administrator.' });
    }
    if (password && password.length < 8) {
      return res.status(400).json({ error: 'Optional initial password must be at least 8 characters.' });
    }

    const [created] = await db
      .insert(teamProfiles)
      .values({
        email,
        fullName,
        role,
        passwordHash: password ? hashPassword(password) : null,
        isActive: true,
      })
      .returning({
        id: teamProfiles.id,
        email: teamProfiles.email,
        fullName: teamProfiles.fullName,
        role: teamProfiles.role,
        isActive: teamProfiles.isActive,
      });

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'ADD_TEAM_MEMBER',
      entityType: 'team_profile',
      entityId: created.id,
      details: { targetEmail: created.email, role: created.role },
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ item: created });
  },
);

teamRouter.patch(
  '/members/:id',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin']),
  async (req: TeamRequest, res: Response) => {
    const id = Number(req.params.id);
    const [target] = await db.select().from(teamProfiles).where(eq(teamProfiles.id, id)).limit(1);
    if (!target) return res.status(404).json({ error: 'Team member not found.' });

    if (target.role === 'super_admin' && req.teamUser!.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only a Super Administrator can modify a Super Administrator account.' });
    }

    const nextRole = req.body?.role ? String(req.body.role) : target.role;
    const nextActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : target.isActive;

    if (!ALL_ROLES.includes(nextRole as TeamRole)) {
      return res.status(400).json({ error: 'Invalid team role.' });
    }
    if (target.id === req.teamUser!.id && (!nextActive || nextRole !== target.role)) {
      return res.status(400).json({ error: 'You cannot deactivate or demote your own active session.' });
    }

    const [updated] = await db
      .update(teamProfiles)
      .set({
        role: nextRole,
        isActive: nextActive,
        updatedAt: new Date(),
      })
      .where(eq(teamProfiles.id, id))
      .returning({
        id: teamProfiles.id,
        email: teamProfiles.email,
        fullName: teamProfiles.fullName,
        role: teamProfiles.role,
        isActive: teamProfiles.isActive,
      });

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'UPDATE_TEAM_MEMBER',
      entityType: 'team_profile',
      entityId: id,
      details: { role: nextRole, isActive: nextActive },
      ipAddress: getClientIp(req),
    });

    res.json({ item: updated });
  },
);

teamRouter.get('/audit-logs', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(150);
  res.json({ items: rows });
});

teamRouter.get('/notifications', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  const rows = await db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(100);
  res.json({ items: rows });
});

teamRouter.get('/settings', requireTeamAuth, async (_req: TeamRequest, res: Response) => {
  await ensureReferenceData();
  const [settings] = await db.select().from(websiteSettings).limit(1);
  res.json({ settings });
});

teamRouter.patch(
  '/settings',
  requireTeamAuth,
  requireRoles(['super_admin', 'admin']),
  async (req: TeamRequest, res: Response) => {
    const [existing] = await db.select().from(websiteSettings).limit(1);
    if (!existing) return res.status(404).json({ error: 'Settings record not initialized.' });

    const [updated] = await db
      .update(websiteSettings)
      .set({
        projectEmail: req.body?.projectEmail ?? existing.projectEmail,
        projectPhone: req.body?.projectPhone ?? existing.projectPhone,
        officeAddress: req.body?.officeAddress ?? existing.officeAddress,
        workingHoursEn: req.body?.workingHoursEn ?? existing.workingHoursEn,
        workingHoursHi: req.body?.workingHoursHi ?? existing.workingHoursHi,
        descriptionEn: req.body?.descriptionEn ?? existing.descriptionEn,
        descriptionHi: req.body?.descriptionHi ?? existing.descriptionHi,
        footerTextEn: req.body?.footerTextEn ?? existing.footerTextEn,
        footerTextHi: req.body?.footerTextHi ?? existing.footerTextHi,
        maxFileSizeMb:
          req.body?.maxFileSizeMb !== undefined
            ? Math.max(1, Math.min(20, Number(req.body.maxFileSizeMb)))
            : existing.maxFileSizeMb,
        maxFilesPerSubmission:
          req.body?.maxFilesPerSubmission !== undefined
            ? Math.max(1, Math.min(10, Number(req.body.maxFilesPerSubmission)))
            : existing.maxFilesPerSubmission,
        supportedLanguages: req.body?.supportedLanguages ?? existing.supportedLanguages,
        updatedByUserId: req.teamUser!.id,
        updatedAt: new Date(),
      })
      .where(eq(websiteSettings.id, existing.id))
      .returning();

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'UPDATE_WEBSITE_SETTINGS',
      entityType: 'website_settings',
      entityId: existing.id,
      ipAddress: getClientIp(req),
    });

    res.json({ settings: updated });
  },
);

// ---------------------------------------------------------------------------
// 8. REPORTS & EXPORTS (CSV, XLSX, JSON-FOR-PDF) WITH ROLE DATA MINIMIZATION
// ---------------------------------------------------------------------------

teamRouter.get('/reports/export', requireTeamAuth, async (req: TeamRequest, res: Response) => {
  const type = req.query.type === 'waste' ? 'waste' : 'complaints';
  const format = req.query.format === 'xlsx' ? 'xlsx' : req.query.format === 'json' ? 'json' : 'csv';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  // Read-only staff get anonymized exports without citizen phone/email PII
  const includeContactPii = req.teamUser!.role !== 'read_only_staff';

  try {
    let rows: Array<Record<string, unknown>> = [];

    if (type === 'complaints') {
      const filters = [];
      if (status) filters.push(eq(complaints.status, status));
      if (category) filters.push(eq(complaints.category, category));

      const data = await db
        .select()
        .from(complaints)
        .where(filters.length > 0 ? and(...filters) : undefined)
        .orderBy(desc(complaints.createdAt));

      rows = data.map((c) => ({
        ReferenceNumber: c.complaintNumber,
        Category: c.category,
        ProblemType: c.problemType,
        Status: c.status,
        Locality: c.locality,
        City: c.city,
        State: c.state,
        PinCode: c.pinCode,
        SubmittedAt: c.createdAt.toISOString(),
        ResolutionDate: c.resolutionDate ? c.resolutionDate.toISOString() : '',
        ...(includeContactPii
          ? { CitizenName: c.citizenName || '', CitizenEmail: c.citizenEmail || '', CitizenPhone: c.citizenPhone || '' }
          : {}),
      }));
    } else {
      const filters = [];
      if (status) filters.push(eq(wasteRequests.status, status));
      if (category) filters.push(eq(wasteRequests.category, category));

      const data = await db
        .select()
        .from(wasteRequests)
        .where(filters.length > 0 ? and(...filters) : undefined)
        .orderBy(desc(wasteRequests.createdAt));

      rows = data.map((w) => ({
        ReferenceNumber: w.requestNumber,
        Category: w.category,
        WasteType: w.wasteType,
        Quantity: `${w.approximateQuantity} ${w.unit}`,
        Status: w.status,
        Locality: w.locality,
        City: w.city,
        ScheduledDate: w.scheduledCollectionDate || '',
        ProcessingMethod: w.processingMethod || '',
        SubmittedAt: w.createdAt.toISOString(),
        ...(includeContactPii
          ? { CitizenName: w.citizenName || '', CitizenEmail: w.citizenEmail || '', CitizenPhone: w.citizenPhone || '' }
          : {}),
      }));
    }

    await recordAuditLog({
      actorUserId: req.teamUser!.id,
      actorEmail: req.teamUser!.email,
      action: 'EXPORT_REPORT',
      entityType: type,
      details: { format, rowCount: rows.length, includeContactPii },
      ipAddress: getClientIp(req),
    });

    if (format === 'json') {
      return res.json({ rows, generatedAt: new Date().toISOString() });
    }

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(`PUBLIC_SETU_${type}`);
      if (rows.length > 0) {
        sheet.columns = Object.keys(rows[0]).map((key) => ({ header: key, key, width: 22 }));
        sheet.addRows(rows);
      } else {
        sheet.addRow(['No matching records']);
      }
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="public-setu-${type}-report.xlsx"`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    // CSV format with formula-injection protection
    const escapeCsv = (val: unknown) => {
      let s = String(val ?? '');
      if (/^[=+\-@]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const headers = rows.length > 0 ? Object.keys(rows[0]) : ['ReferenceNumber'];
    const csvLines = [headers.join(','), ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(','))];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="public-setu-${type}-report.csv"`);
    return res.send(csvLines.join('\n'));
  } catch (err) {
    console.error('Report export error:', err);
    res.status(500).json({ error: 'Unable to export report.' });
  }
});
