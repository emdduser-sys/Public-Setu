import { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { auditLogs, teamProfiles } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyTeamSessionToken } from './security.ts';

export type TeamRole =
  | 'super_admin'
  | 'admin'
  | 'complaint_manager'
  | 'waste_manager'
  | 'read_only_staff';

export interface AuthenticatedTeamUser {
  id: number;
  email: string;
  fullName: string;
  role: TeamRole;
  isActive: boolean;
  firebaseUid: string | null;
}

export interface TeamRequest extends Request {
  teamUser?: AuthenticatedTeamUser;
}

export const ALL_ROLES: TeamRole[] = [
  'super_admin',
  'admin',
  'complaint_manager',
  'waste_manager',
  'read_only_staff',
];

export function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export async function recordAuditLog(params: {
  actorUserId?: number | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorUserId: params.actorUserId ?? null,
      actorEmail: params.actorEmail ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId !== undefined && params.entityId !== null ? String(params.entityId) : null,
      detailsJson: params.details ? JSON.stringify(params.details) : null,
      ipAddress: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error('Failed to record audit log:', err);
  }
}

export const requireTeamAuth = async (req: TeamRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in to the Team Area.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Missing authentication token.' });
  }

  try {
    // 1. Check password-session HMAC token
    if (token.startsWith('ps_sess.')) {
      const payload = verifyTeamSessionToken(token);
      if (!payload) {
        return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      }
      const [profile] = await db
        .select()
        .from(teamProfiles)
        .where(eq(teamProfiles.id, payload.uid))
        .limit(1);

      if (!profile || !profile.isActive) {
        return res.status(403).json({ error: 'Team account is deactivated or not found.' });
      }

      req.teamUser = {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role as TeamRole,
        isActive: profile.isActive,
        firebaseUid: profile.firebaseUid,
      };
      return next();
    }

    // 2. Otherwise verify Firebase ID token
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase().trim();
    if (!email) {
      return res.status(403).json({ error: 'Authenticated Google account does not include an email address.' });
    }

    // Look up by firebaseUid first, then invited email
    let [profile] = await db
      .select()
      .from(teamProfiles)
      .where(eq(teamProfiles.firebaseUid, decoded.uid))
      .limit(1);

    if (!profile) {
      const [invited] = await db
        .select()
        .from(teamProfiles)
        .where(eq(teamProfiles.email, email))
        .limit(1);

      if (invited) {
        const [updated] = await db
          .update(teamProfiles)
          .set({
            firebaseUid: decoded.uid,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(teamProfiles.id, invited.id))
          .returning();
        profile = updated;
      }
    }

    if (!profile) {
      return res.status(403).json({
        error: 'Your account is not authorised in PUBLIC SETU Team Area. Ask a Super Administrator to add your email, or complete initial administrator setup if no administrator exists yet.',
        code: 'TEAM_NOT_PROVISIONED',
      });
    }

    if (!profile.isActive) {
      return res.status(403).json({ error: 'Your team account has been deactivated by an administrator.' });
    }

    req.teamUser = {
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      role: profile.role as TeamRole,
      isActive: profile.isActive,
      firebaseUid: profile.firebaseUid,
    };
    return next();
  } catch (err) {
    console.error('Auth verification failed:', err);
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const requireRoles = (allowedRoles: TeamRole[]) => {
  return (req: TeamRequest, res: Response, next: NextFunction) => {
    if (!req.teamUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.teamUser.role)) {
      return res.status(403).json({
        error: `Access denied for role "${req.teamUser.role}". Required role: ${allowedRoles.join(', ')}.`,
      });
    }
    next();
  };
};
