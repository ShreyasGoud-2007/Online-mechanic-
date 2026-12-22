import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getProfile } from '../lib/api';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export const ROLE_HOME_PATHS = {
  customer: '/dashboard',
  mechanic: '/mechanic',
  admin: '/admin',
};

export function getHomePathForRole(role) {
  return ROLE_HOME_PATHS[role] || '/';
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadProfile = useCallback(async (authUser) => {
    if (!authUser) {
      setProfile(null);
      return null;
    }

    try {
      const data = await getProfile(authUser.id);
      setProfile(data);
      return data;
    } catch (err) {
      setAuthError(err.message);
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        const {
          data: { session: currentSession },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (!mounted) return;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);

        if (currentSession?.user) {
          await loadProfile(currentSession.user);
        }
      } catch (err) {
        if (mounted) {
          setAuthError(err.message);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setAuthError(null);

      if (nextSession?.user) {
        await loadProfile(nextSession.user);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = async ({ email, password }) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    if (data.user) {
      await loadProfile(data.user);
    }
    return data;
  };

  const signUp = async ({
    email,
    password,
    fullName,
    phone,
    role = 'customer',
    city = 'Hyderabad',
  }) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          role,
          city,
        },
      },
    });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    if (data.user && data.session) {
      await loadProfile(data.user);
    }
    return data;
  };

  const signOut = async () => {
    setAuthError(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (!user) return null;
    return loadProfile(user);
  };

  const role = profile?.role || user?.user_metadata?.role || null;

  const value = {
    session,
    user,
    profile,
    role,
    loading,
    authError,
    signIn,
    signUp,
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
