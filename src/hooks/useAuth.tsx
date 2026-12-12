import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { generateUserKeyBundle } from '@/lib/pqc';
import { logSecurityEvent } from '@/lib/securityEvents';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, displayName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: window.location.origin,
      },
    });

    if (!error) {
      // Generate PQC keys after signup - will be stored when user confirms email and logs in
      // Keys are generated on first login instead
    }

    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (!error && data.user) {
      logSecurityEvent(data.user.id, 'login', `User logged in: ${email}`);

      const { data: profile } = await supabase
        .from('profiles')
        .select('kyber_public_key')
        .eq('user_id', data.user.id)
        .single();

      if (profile && !profile.kyber_public_key) {
        const keys = generateUserKeyBundle();
        await supabase
          .from('profiles')
          .update({
            kyber_public_key: keys.kyber.publicKey,
            kyber_private_key: keys.kyber.privateKey,
            dilithium_public_key: keys.dilithium.publicKey,
            dilithium_private_key: keys.dilithium.privateKey,
            keys_created_at: keys.createdAt,
          })
          .eq('user_id', data.user.id);
        logSecurityEvent(data.user.id, 'key_generation', 'PQC key pair generated on first login');
      }
    }

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
