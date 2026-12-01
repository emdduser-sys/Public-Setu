import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. team_profiles
export const teamProfiles = pgTable(
  'team_profiles',
  {
    id: serial('id').primaryKey(),
    firebaseUid: text('firebase_uid').unique(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    role: text('role').notNull().default('read_only_staff'),
    passwordHash: text('password_hash'),
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_team_profiles_email').on(table.email)],
);

// 2. departments
export const departments = pgTable('departments', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  categoryScope: text('category_scope').notNull().default('general'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  description: text('description'),
  isExternalPending: boolean('is_external_pending').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. processing_partners
export const processingPartners = pgTable('processing_partners', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  organisationType: text('organisation_type').notNull(),
  contactPerson: text('contact_person').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  city: text('city').notNull(),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  servicesSupported: text('services_supported').notNull().default('both'),
  isVerified: boolean('is_verified').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. complaints
export const complaints = pgTable(
  'complaints',
  {
    id: serial('id').primaryKey(),
    complaintNumber: text('complaint_number').notNull().unique(),
    category: text('category').notNull(),
    problemType: text('problem_type').notNull(),
    description: text('description').notNull(),
    address: text('address').notNull(),
    locality: text('locality').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    pinCode: text('pin_code').notNull(),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    citizenName: text('citizen_name'),
    citizenPhone: text('citizen_phone'),
    citizenEmail: text('citizen_email'),
    status: text('status').notNull().default('received'),
    assignedDepartmentId: integer('assigned_department_id').references(() => departments.id),
    rejectionReason: text('rejection_reason'),
    resolutionDescription: text('resolution_description'),
    resolutionDate: timestamp('resolution_date'),
    resolvedByUserId: integer('resolved_by_user_id').references(() => teamProfiles.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_complaints_number').on(table.complaintNumber),
    index('idx_complaints_category').on(table.category),
    index('idx_complaints_status').on(table.status),
    index('idx_complaints_locality').on(table.locality),
    index('idx_complaints_department').on(table.assignedDepartmentId),
    index('idx_complaints_created').on(table.createdAt),
  ],
);

// 5. complaint_attachments
export const complaintAttachments = pgTable(
  'complaint_attachments',
  {
    id: serial('id').primaryKey(),
    complaintId: integer('complaint_id')
      .notNull()
      .references(() => complaints.id, { onDelete: 'cascade' }),
    storagePath: text('storage_path').notNull(),
    originalFilename: text('original_filename').notNull(),
    mimeType: text('mime_type').notNull(),
    fileSize: integer('file_size').notNull(),
    fileRole: text('file_role').notNull().default('citizen'),
    uploadedByUserId: integer('uploaded_by_user_id').references(() => teamProfiles.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_complaint_attachments_cid').on(table.complaintId)],
);

// 6. complaint_status_history
export const complaintStatusHistory = pgTable(
  'complaint_status_history',
  {
    id: serial('id').primaryKey(),
    complaintId: integer('complaint_id')
      .notNull()
      .references(() => complaints.id, { onDelete: 'cascade' }),
    previousStatus: text('previous_status'),
    newStatus: text('new_status').notNull(),
    actingUserId: integer('acting_user_id').references(() => teamProfiles.id),
    publicSafeMessage: text('public_safe_message').notNull(),
    internalNote: text('internal_note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_complaint_history_cid').on(table.complaintId)],
);

// 7. complaint_internal_notes
export const complaintInternalNotes = pgTable(
  'complaint_internal_notes',
  {
    id: serial('id').primaryKey(),
    complaintId: integer('complaint_id')
      .notNull()
      .references(() => complaints.id, { onDelete: 'cascade' }),
    authorUserId: integer('author_user_id')
      .notNull()
      .references(() => teamProfiles.id),
    note: text('note').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_complaint_notes_cid').on(table.complaintId)],
);

// 8. waste_requests
export const wasteRequests = pgTable(
  'waste_requests',
  {
    id: serial('id').primaryKey(),
    requestNumber: text('request_number').notNull().unique(),
    category: text('category').notNull(),
    wasteType: text('waste_type').notNull(),
    approximateQuantity: text('approximate_quantity').notNull(),
    unit: text('unit').notNull(),
    address: text('address').notNull(),
    locality: text('locality').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    pinCode: text('pin_code').notNull(),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    availableCollectionDate: text('available_collection_date'),
    collectionFrequency: text('collection_frequency'),
    description: text('description').notNull(),
    citizenName: text('citizen_name'),
    citizenPhone: text('citizen_phone'),
    citizenEmail: text('citizen_email'),
    status: text('status').notNull().default('received'),
    assignedPartnerId: integer('assigned_partner_id').references(() => processingPartners.id),
    scheduledCollectionDate: text('scheduled_collection_date'),
    processingMethod: text('processing_method'),
    rejectionReason: text('rejection_reason'),
    collectedAt: timestamp('collected_at'),
    processedAt: timestamp('processed_at'),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_waste_number').on(table.requestNumber),
    index('idx_waste_category').on(table.category),
    index('idx_waste_status').on(table.status),
    index('idx_waste_created').on(table.createdAt),
  ],
);

// 9. waste_attachments
export const wasteAttachments = pgTable(
  'waste_attachments',
  {
    id: serial('id').primaryKey(),
    wasteRequestId: integer('waste_request_id')
      .notNull()
      .references(() => wasteRequests.id, { onDelete: 'cascade' }),
    storagePath: text('storage_path').notNull(),
    originalFilename: text('original_filename').notNull(),
    mimeType: text('mime_type').notNull(),
    fileSize: integer('file_size').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_waste_attachments_wid').on(table.wasteRequestId)],
);

// 10. waste_collection_history
export const wasteCollectionHistory = pgTable(
  'waste_collection_history',
  {
    id: serial('id').primaryKey(),
    wasteRequestId: integer('waste_request_id')
      .notNull()
      .references(() => wasteRequests.id, { onDelete: 'cascade' }),
    previousStatus: text('previous_status'),
    newStatus: text('new_status').notNull(),
    actingUserId: integer('acting_user_id').references(() => teamProfiles.id),
    partnerId: integer('partner_id').references(() => processingPartners.id),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_waste_history_wid').on(table.wasteRequestId)],
);

// 11. contact_messages
export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'),
  internalNote: text('internal_note'),
  handledByUserId: integer('handled_by_user_id').references(() => teamProfiles.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. feedback
export const feedback = pgTable('feedback', {
  id: serial('id').primaryKey(),
  name: text('name'),
  email: text('email'),
  category: text('category').notNull(),
  message: text('message').notNull(),
  rating: integer('rating'),
  status: text('status').notNull().default('new'),
  teamNotes: text('team_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 13. partner_applications
export const partnerApplications = pgTable('partner_applications', {
  id: serial('id').primaryKey(),
  organisationName: text('organisation_name').notNull(),
  organisationType: text('organisation_type').notNull(),
  contactPerson: text('contact_person').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  servicesOffered: text('services_offered').notNull(),
  message: text('message').notNull(),
  documentPath: text('document_path'),
  documentOriginalName: text('document_original_name'),
  documentMimeType: text('document_mime_type'),
  documentSize: integer('document_size'),
  status: text('status').notNull().default('pending_review'),
  reviewNotes: text('review_notes'),
  reviewedByUserId: integer('reviewed_by_user_id').references(() => teamProfiles.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 14. announcements
export const announcements = pgTable(
  'announcements',
  {
    id: serial('id').primaryKey(),
    titleEn: text('title_en').notNull(),
    titleHi: text('title_hi').notNull(),
    summaryEn: text('summary_en').notNull(),
    summaryHi: text('summary_hi').notNull(),
    bodyEn: text('body_en').notNull(),
    bodyHi: text('body_hi').notNull(),
    category: text('category').notNull().default('general'),
    isPublished: boolean('is_published').notNull().default(false),
    publishedAt: timestamp('published_at'),
    authorUserId: integer('author_user_id').references(() => teamProfiles.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_announcements_published').on(table.isPublished, table.publishedAt)],
);

// 15. notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  notificationType: text('notification_type').notNull(),
  recipient: text('recipient').notNull(),
  channel: text('channel').notNull(),
  provider: text('provider').notNull(),
  deliveryStatus: text('delivery_status').notNull(),
  failureReason: text('failure_reason'),
  relatedEntityType: text('related_entity_type'),
  relatedEntityId: integer('related_entity_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 16. audit_logs
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorUserId: integer('actor_user_id').references(() => teamProfiles.id),
    actorEmail: text('actor_email'),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    detailsJson: text('details_json'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_audit_logs_created').on(table.createdAt)],
);

// 17. website_settings
export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  projectEmail: text('project_email').notNull(),
  projectPhone: text('project_phone').notNull(),
  officeAddress: text('office_address').notNull(),
  workingHoursEn: text('working_hours_en').notNull(),
  workingHoursHi: text('working_hours_hi').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionHi: text('description_hi').notNull(),
  footerTextEn: text('footer_text_en').notNull(),
  footerTextHi: text('footer_text_hi').notNull(),
  maxFileSizeMb: integer('max_file_size_mb').notNull().default(5),
  maxFilesPerSubmission: integer('max_files_per_submission').notNull().default(5),
  supportedLanguages: text('supported_languages').notNull().default('en,hi'),
  updatedByUserId: integer('updated_by_user_id').references(() => teamProfiles.id),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 18. awareness_articles
export const awarenessArticles = pgTable('awareness_articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  topic: text('topic').notNull(),
  titleEn: text('title_en').notNull(),
  titleHi: text('title_hi').notNull(),
  summaryEn: text('summary_en').notNull(),
  summaryHi: text('summary_hi').notNull(),
  bodyEn: text('body_en').notNull(),
  bodyHi: text('body_hi').notNull(),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 19. technical_support_tickets
export const technicalSupportTickets = pgTable('technical_support_tickets', {
  id: serial('id').primaryKey(),
  ticketNumber: text('ticket_number').notNull().unique(),
  reporterName: text('reporter_name'),
  reporterEmail: text('reporter_email'),
  pageUrl: text('page_url'),
  issueCategory: text('issue_category').notNull(),
  description: text('description').notNull(),
  browserInfo: text('browser_info'),
  status: text('status').notNull().default('open'),
  teamNotes: text('team_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const complaintsRelations = relations(complaints, ({ one, many }) => ({
  assignedDepartment: one(departments, {
    fields: [complaints.assignedDepartmentId],
    references: [departments.id],
  }),
  resolvedBy: one(teamProfiles, {
    fields: [complaints.resolvedByUserId],
    references: [teamProfiles.id],
  }),
  attachments: many(complaintAttachments),
  statusHistory: many(complaintStatusHistory),
  internalNotes: many(complaintInternalNotes),
}));

export const complaintAttachmentsRelations = relations(complaintAttachments, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintAttachments.complaintId],
    references: [complaints.id],
  }),
}));

export const complaintStatusHistoryRelations = relations(complaintStatusHistory, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintStatusHistory.complaintId],
    references: [complaints.id],
  }),
  actingUser: one(teamProfiles, {
    fields: [complaintStatusHistory.actingUserId],
    references: [teamProfiles.id],
  }),
}));

export const complaintInternalNotesRelations = relations(complaintInternalNotes, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintInternalNotes.complaintId],
    references: [complaints.id],
  }),
  author: one(teamProfiles, {
    fields: [complaintInternalNotes.authorUserId],
    references: [teamProfiles.id],
  }),
}));

export const wasteRequestsRelations = relations(wasteRequests, ({ one, many }) => ({
  assignedPartner: one(processingPartners, {
    fields: [wasteRequests.assignedPartnerId],
    references: [processingPartners.id],
  }),
  attachments: many(wasteAttachments),
  collectionHistory: many(wasteCollectionHistory),
}));

export const wasteAttachmentsRelations = relations(wasteAttachments, ({ one }) => ({
  wasteRequest: one(wasteRequests, {
    fields: [wasteAttachments.wasteRequestId],
    references: [wasteRequests.id],
  }),
}));

export const wasteCollectionHistoryRelations = relations(wasteCollectionHistory, ({ one }) => ({
  wasteRequest: one(wasteRequests, {
    fields: [wasteCollectionHistory.wasteRequestId],
    references: [wasteRequests.id],
  }),
  actingUser: one(teamProfiles, {
    fields: [wasteCollectionHistory.actingUserId],
    references: [teamProfiles.id],
  }),
  partner: one(processingPartners, {
    fields: [wasteCollectionHistory.partnerId],
    references: [processingPartners.id],
  }),
}));
