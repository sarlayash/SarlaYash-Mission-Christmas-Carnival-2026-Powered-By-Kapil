import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

export interface AuthState {
  user: User | null;
  loading: boolean;
  signingIn: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<User | null>;
  logOff: () => Promise<void>;
  clearError: () => void;
}

function isGenuineGoogleUser(user: User | null): boolean {
  if (!user) return false;
  if (user.isAnonymous) return false;
  const hasGoogleProvider = user.providerData.some((p) => p.providerId === 'google.com');
  return hasGoogleProvider && Boolean(user.email);
}

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and tap Sign in with Google again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing Google verification.';
    case 'auth/cancelled-popup-request':
      return 'Previous sign-in window was cancelled. Please try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled yet in Firebase Console → Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Google Sign-In. Please check your internet connection.';
    default:
      return 'Could not complete Google Sign-In. Please try again.';
  }
}

export function useGoogleAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isGenuineGoogleUser(nextUser)) {
        // Strictly allow only genuine Google accounts
        await signOut(auth).catch(() => {});
        setUser(null);
        setError('Only verified Google accounts are permitted to play.');
      } else {
        setUser(nextUser);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setError(null);
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isGenuineGoogleUser(cred.user)) {
        await signOut(auth).catch(() => {});
        setError('Only genuine Google accounts are allowed.');
        return null;
      }
      setUser(cred.user);
      return cred.user;
    } catch (err) {
      setError(mapAuthError(err));
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logOff = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      await signOut(auth);
      setUser(null);
    } catch {
      setError('Could not sign out right now. Please try again.');
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    user,
    loading,
    signingIn,
    error,
    signInWithGoogle,
    logOff,
    clearError,
  };
}
