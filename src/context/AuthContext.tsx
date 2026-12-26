import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { isAuthorizedAdminEmail } from '../utils/esportsUtils';
import { saveAdminRegistry, upsertUserProfile } from '../services/esportsService';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const allowed = isAuthorizedAdminEmail(
        firebaseUser.email,
        firebaseUser.emailVerified
      );

      if (!allowed) {
        setIsAdmin(false);
        setUser(null);
        setAuthReady(true);
        setAuthError(
          'Access denied. Only the authorized administrator account can access the admin console.'
        );
        try {
          await signOut(auth);
        } catch {
          // Ignore signOut cleanup errors
        }
        return;
      }

      setUser(firebaseUser);
      setIsAdmin(true);
      setAuthReady(true);

      // Sync trusted admin doc silently on verified admin login
      try {
        const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (!adminDoc.exists() && firebaseUser.email) {
          await saveAdminRegistry(firebaseUser.uid, firebaseUser.email);
        }
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        await upsertUserProfile({
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || '4B Admin',
          role: 'admin',
          isNew: !userDoc.exists(),
        });
      } catch {
        // Non-fatal profile sync error
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const allowed = isAuthorizedAdminEmail(cred.user.email, cred.user.emailVerified);
      if (!allowed) {
        await signOut(auth);
        setIsAdmin(false);
        setUser(null);
        setAuthError(
          'Access denied. Only the authorized administrator account can access the admin console.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('auth/unauthorized-domain')) {
        setAuthError(
          `Sign-in is blocked because "${window.location.hostname}" is not yet in Firebase Authentication → Settings → Authorized domains.`
        );
      } else if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        isAdmin,
        authLoading,
        authError,
        signInWithGoogle,
        signOutUser,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
