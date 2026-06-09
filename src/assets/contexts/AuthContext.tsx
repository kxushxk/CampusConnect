import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type Profile = {
  id: string;
  full_name: string;
  email: string;
  student_id?: string;
  registration_number?: string;
  department?: string;
  year_of_study?: number;
  avatar_url?: string;
  phone?: string;
  bio?: string;
};

type AuthContextType = {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, registrationNumber: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: any }>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        // Defer Supabase calls to avoid deadlock inside the callback
        setTimeout(() => fetchProfile(session.user.id), 0);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      else setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchProfile(userId: string) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) setProfile(data as Profile);
    setLoading(false);
  }

  async function signUp(email: string, password: string, fullName: string, registrationNumber: string) {
    const redirectUrl = `${window.location.origin}/`;
    const trimmedReg = registrationNumber.trim();

    // Pre-check uniqueness (RLS allows authenticated reads only; use a head count via rpc-less select)
    // We rely on the unique index as the authoritative check; pre-check is best-effort.
    try {
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('registration_number', trimmedReg)
        .maybeSingle();
      if (existing) {
        return {
          error: {
            message:
              'This registration number is already in use. Each student can only create one account.',
          },
        };
      }
    } catch {
      // ignore — final guard is the unique index in the trigger insert
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name: fullName, registration_number: trimmedReg },
      },
    });
    if (error) return { error };

    // The handle_new_user() trigger will attempt to insert the registration_number.
    // If a duplicate slipped past the pre-check, the unique index will cause the
    // trigger to fail and surface a generic error — translate it to our message
    // by re-checking and signing the orphaned user out.
    const { data: created } = await supabase
      .from('profiles')
      .select('registration_number')
      .eq('registration_number', trimmedReg);
    if (!created || created.length === 0) {
      await supabase.auth.signOut();
      return {
        error: {
          message:
            'This registration number is already in use. Each student can only create one account.',
        },
      };
    }
    return { error: null };
  }

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  async function updateProfile(updates: Partial<Profile>) {
    if (!user) return { error: 'Not authenticated' };
    const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
    if (!error) setProfile(prev => prev ? { ...prev, ...updates } : null);
    return { error };
  }

  return (
    <AuthContext.Provider value={{ user, profile, session, loading, signUp, signIn, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

