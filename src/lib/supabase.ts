import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      supabaseUrl.startsWith('http') &&
      supabaseServiceKey
  );
}

let _supabasePublic: SupabaseClient | null = null;
let _supabaseAdmin: SupabaseClient | null = null;

const noStoreFetch: typeof fetch = (url, options = {}) =>
  fetch(url, { ...options, cache: 'no-store' });

export function getSupabasePublic(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!_supabasePublic) {
    _supabasePublic = createClient(supabaseUrl, supabaseAnonKey, {
      global: { fetch: noStoreFetch },
    });
  }
  return _supabasePublic;
}

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!_supabaseAdmin) {
    _supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { fetch: noStoreFetch },
    });
  }
  return _supabaseAdmin;
}
