import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { Lang, UI_COPY } from '../i18n/translations.ts';

export interface WebsiteSettingsData {
  projectEmail: string;
  projectPhone: string;
  officeAddress: string;
  workingHoursEn: string;
  workingHoursHi: string;
  descriptionEn: string;
  descriptionHi: string;
  footerTextEn: string;
  footerTextHi: string;
  maxFileSizeMb: number;
  maxFilesPerSubmission: number;
  supportedLanguages: string;
}

export interface PublicAnnouncement {
  id: number;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  bodyEn: string;
  bodyHi: string;
  category: string;
  publishedAt: string | null;
}

export interface AwarenessArticle {
  id: number;
  slug: string;
  topic: string;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  bodyEn: string;
  bodyHi: string;
}

export interface VerifiedFacility {
  id: number;
  name: string;
  organisationType: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  servicesSupported: string;
}

export interface TeamUserProfile {
  id: number;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'complaint_manager' | 'waste_manager' | 'read_only_staff';
  isActive: boolean;
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof UI_COPY)['en'];
  settings: WebsiteSettingsData | null;
  announcements: PublicAnnouncement[];
  awarenessArticles: AwarenessArticle[];
  verifiedFacilities: VerifiedFacility[];
  bootstrapLoading: boolean;
  refreshPublicBootstrap: () => Promise<void>;

  // Team Auth state (held strictly in JS memory, never localStorage)
  teamUser: TeamUserProfile | null;
  authToken: string | null;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<string | null>;
  signInWithPassword: (email: string, password: string) => Promise<boolean>;
  setSessionFromBootstrap: (token: string | null, user: TeamUserProfile) => void;
  signOutTeam: () => Promise<void>;
  refreshTeamSession: (overrideToken?: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>('en');
  const [settings, setSettings] = useState<WebsiteSettingsData | null>(null);
  const [announcements, setAnnouncements] = useState<PublicAnnouncement[]>([]);
  const [awarenessArticles, setAwarenessArticles] = useState<AwarenessArticle[]>([]);
  const [verifiedFacilities, setVerifiedFacilities] = useState<VerifiedFacility[]>([]);
  const [bootstrapLoading, setBootstrapLoading] = useState(true);

  const [teamUser, setTeamUser] = useState<TeamUserProfile | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshPublicBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings || null);
        setAnnouncements(data.announcements || []);
        setAwarenessArticles(data.awarenessArticles || []);
        setVerifiedFacilities(data.verifiedFacilities || []);
      }
    } catch (err) {
      console.error('Failed to load public bootstrap:', err);
    } finally {
      setBootstrapLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicBootstrap();
  }, [refreshPublicBootstrap]);

  const verifyWithBackend = useCallback(async (token: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/team/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setTeamUser(data.user);
        setAuthToken(token);
        setAuthError(null);
        return true;
      } else {
        const errData = await res.json().catch(() => ({}));
        setTeamUser(null);
        if (errData.code !== 'TEAM_NOT_PROVISIONED') {
          setAuthError(errData.error || 'Team authorization denied.');
        } else {
          setAuthError(errData.error);
        }
        return false;
      }
    } catch {
      setTeamUser(null);
      setAuthError('Unable to verify team session with server.');
      return false;
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          setAuthToken(idToken);
          await verifyWithBackend(idToken);
        } catch {
          setTeamUser(null);
        }
      } else {
        // Keep password-session token if active in memory
        setTeamUser((prev) => (authToken?.startsWith('ps_sess.') ? prev : null));
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, [verifyWithBackend]);

  const signInWithGoogle = useCallback(async (): Promise<string | null> => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await result.user.getIdToken();
      setAuthToken(idToken);
      await verifyWithBackend(idToken);
      return idToken;
    } catch (err: any) {
      setAuthError(err?.message || 'Google Sign-In was cancelled or failed.');
      return null;
    }
  }, [verifyWithBackend]);

  const signInWithPassword = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/team/auth/login-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Sign in failed.');
        return false;
      }
      setAuthToken(data.token);
      setTeamUser(data.user);
      return true;
    } catch {
      setAuthError('Network error while signing in.');
      return false;
    }
  }, []);

  const setSessionFromBootstrap = useCallback((token: string | null, user: TeamUserProfile) => {
    if (token) setAuthToken(token);
    setTeamUser(user);
    setAuthError(null);
  }, []);

  const signOutTeam = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
    } catch {
      // ignore if password-only session
    }
    setAuthToken(null);
    setTeamUser(null);
    setAuthError(null);
  }, []);

  const refreshTeamSession = useCallback(
    async (overrideToken?: string) => {
      const tok = overrideToken || authToken;
      if (tok) {
        await verifyWithBackend(tok);
      }
    },
    [authToken, verifyWithBackend],
  );

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: UI_COPY[lang],
        settings,
        announcements,
        awarenessArticles,
        verifiedFacilities,
        bootstrapLoading,
        refreshPublicBootstrap,
        teamUser,
        authToken,
        authLoading,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signInWithPassword,
        setSessionFromBootstrap,
        signOutTeam,
        refreshTeamSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
