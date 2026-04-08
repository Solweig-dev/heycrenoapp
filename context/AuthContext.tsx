import React, { createContext, useContext, useEffect, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase, EMAIL_REDIRECT_URL } from "../lib/supabase";
import { api, type ApiUser } from "../lib/api";

type AppUser = ApiUser;

type AuthState = {
  session: Session | null;
  user: AppUser | null;
  needsOnboarding: boolean;
  loading: boolean;
  signUp: (
    email: string,
    password: string
  ) => Promise<{ error?: string; needsEmailConfirmation?: boolean }>;
  signIn: (
    email: string,
    password: string
  ) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  completeOnboarding: (data: {
    first_name: string;
    last_name: string;
    professional_activity: string;
    city: string;
    postal_code: string;
    intervention_radius_km: number;
  }) => Promise<{ error?: string }>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loading, setLoading] = useState(true);

  async function fetchUser() {
    const { data, status } = await api.me();
    if (status === 200 && data) {
      setUser(data);
      setNeedsOnboarding(false);
    } else if (status === 403) {
      setNeedsOnboarding(true);
      setUser(null);
    } else {
      setUser(null);
      setNeedsOnboarding(false);
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        fetchUser().finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchUser();
      } else {
        setUser(null);
        setNeedsOnboarding(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signUp(
    email: string,
    password: string
  ): Promise<{ error?: string; needsEmailConfirmation?: boolean }> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: EMAIL_REDIRECT_URL },
    });
    if (error) {
      if (error.message.includes("already registered")) {
        return { error: "Un compte existe déjà avec cette adresse" };
      }
      return { error: error.message };
    }
    // Supabase returns a user but no session when email confirmation is required
    if (data.user && !data.session) {
      return { needsEmailConfirmation: true };
    }
    return {};
  }

  async function signIn(
    email: string,
    password: string
  ): Promise<{ error?: string }> {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return { error: "Email ou mot de passe incorrect" };
    }
    return {};
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setNeedsOnboarding(false);
  }

  async function completeOnboarding(data: {
    first_name: string;
    last_name: string;
    professional_activity: string;
    city: string;
    postal_code: string;
    intervention_radius_km: number;
  }): Promise<{ error?: string }> {
    const { data: result, error, status } = await api.onboarding(data);
    if (error) {
      return { error };
    }
    if ((status === 201 || status === 200) && result?.user) {
      setUser(result.user);
      setNeedsOnboarding(false);
    }
    return {};
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        needsOnboarding,
        loading,
        signUp,
        signIn,
        signOut,
        completeOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
