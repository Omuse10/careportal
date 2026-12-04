import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Professional } from '@/types';

interface AuthContextValue {
  session: Session | null;
  authUser: User | null;
  profile: Professional | null;
  loading: boolean;
  passwordRecovery: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    profileData: Omit<Professional, 'id' | 'avatarColor' | 'avatarInitials' | 'isAdmin' | 'isActive'>
  ) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  updateEmail: (newEmail: string, currentPassword: string) => Promise<{ error: string | null }>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<{ error: string | null }>
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  completePasswordReset: (newPassword: string) => Promise<{ error: string | null }>;
  updateProfileName: (newName: string) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const colors = [
  'bg-teal-500',
  'bg-amber-500',
  'bg-sky-500',
  'bg-rose-400',
  'bg-indigo-400',
  'bg-violet-400',
  'bg-emerald-400',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Professional | null>(null);
  const [loading, setLoading] = useState(true);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  const fetchProfile = useCallback(async (userId: string): Promise<Professional | null> => {
    const { data, error } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
    if (!data) return null;
    const r = data as {
      id: string;
      full_name: string;
      email: string;
      role: Professional['role'];
      qualifications: string;
      specialty: string[];
      experience: string;
      bio: string;
      avatar_color: string;
      avatar_initials: string;
      is_admin: boolean;
      is_active: boolean;
      removed_at: string | null;
    };
    return {
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      role: r.role,
      qualifications: r.qualifications,
      specialty: r.specialty ?? [],
      experience: r.experience,
      bio: r.bio,
      avatarColor: r.avatar_color,
      avatarInitials: r.avatar_initials,
      isAdmin: r.is_admin ?? false,
      isActive: r.is_active ?? true,
      removedAt: r.removed_at ?? null,
    };
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthUser(session?.user ?? null);

      if (session?.user) {
        (async () => {
          const p = await fetchProfile(session.user.id);
          setProfile(p);
          setLoading(false);
        })();
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, sess) => {
      setSession(sess);
      setAuthUser(sess?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (!sess) setPasswordRecovery(false);

      if (sess?.user) {
        (async () => {
          const p = await fetchProfile(sess.user.id);
          setProfile(p);
          setLoading(false);
        })();
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return { error: null };
  }, []);

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      profileData: Omit<Professional, 'id' | 'avatarColor' | 'avatarInitials' | 'isAdmin' | 'isActive'>
    ) => {
      const { data: authData, error } = await supabase.auth.signUp({ email, password });
      if (error) return { error: error.message };
      if (!authData.user) return { error: 'Failed to create account.' };

      const colorIdx = Math.floor(Math.random() * colors.length);
      const newProfile = {
        id: authData.user.id,
        full_name: profileData.fullName,
        email,
        role: profileData.role,
        qualifications: profileData.qualifications,
        specialty: profileData.specialty,
        experience: profileData.experience,
        bio: profileData.bio,
        avatar_color: colors[colorIdx],
        avatar_initials: getInitials(profileData.fullName),
        is_demo: false,
      };

      const { error: profileError } = await supabase.from('professionals').insert(newProfile);
      if (profileError) return { error: profileError.message };

      return { error: null };
    },
    []
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
    setAuthUser(null);
  }, []);

  const updateEmail = useCallback(async (newEmail: string, currentPassword: string): Promise<{ error: string | null }> => {
    const { data: fnData, error: fnError } = await supabase.functions.invoke('update-auth-email', {
      body: { email: newEmail, currentPassword },
    });
    if (fnError) {
      return { error: 'Could not reach the server. Please check your connection and try again.' };
    }
    if (fnData?.error) {
      return { error: fnData.error };
    }
    if (!fnData?.success) {
      return { error: 'Could not update the email. Please try again.' };
    }
    setProfile((prev) => prev ? { ...prev, email: newEmail } : prev);
    return { error: null };
  }, []);

  const updatePassword = useCallback(async (currentPassword: string, newPassword: string): Promise<{ error: string | null }> => {
    const { data: fnData, error: fnError } = await supabase.functions.invoke('update-auth-password', {
      body: { currentPassword, newPassword },
    });
    if (fnError) {
      return { error: 'Could not reach the server. Please check your connection and try again.' };
    }
    if (fnData?.error) {
      return { error: fnData.error };
    }
    if (!fnData?.success) {
      return { error: 'Could not update the password. Please try again.' };
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: fnData.email,
      password: newPassword,
    });
    if (signInError) {
      return { error: 'Password updated, but you were signed out. Please sign in with your new password.' };
    }
    return { error: null };
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return { error: error.message };
    return { error: null };
  }, []);

  const completePasswordReset = useCallback(
    async (newPassword: string): Promise<{ error: string | null }> => {
      if (!authUser) return { error: 'This reset link is invalid or has expired.' };
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };
      setPasswordRecovery(false);
      return { error: null };
    },
    [authUser]
  );

  const updateProfileName = useCallback(async (newName: string): Promise<{ error: string | null }> => {
    if (!authUser) return { error: 'Not signed in.' };
    const { error } = await supabase
      .from('professionals')
      .update({ full_name: newName })
      .eq('id', authUser.id);
    if (error) return { error: error.message };
    setProfile((prev) => prev ? { ...prev, fullName: newName } : prev);
    return { error: null };
  }, [authUser]);

  const value: AuthContextValue = {
    session,
    authUser,
    profile,
    loading,
    passwordRecovery,
    signIn,
    signUp,
    signOut,
    updateEmail,
    updatePassword,
    resetPassword,
    completePasswordReset,
    updateProfileName,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
