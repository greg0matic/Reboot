
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_ANON_KEY || ''
);

export function useAuth() {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function authFetch(url: string, options: any = {}) {
    const opts = options || {};
    const headers = opts.headers || {};
    headers['Authorization'] = `Bearer ${session?.access_token}`;
    opts.headers = headers;
    const response = await fetch(url, opts);
    if (response.status === 401) {
      navigate("/auth");
    }
    return response;
  }

  return { session, authFetch };
}
