import {createClient, type SupabaseClient} from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

const looksLikePlaceholder =
  !rawUrl ||
  !rawAnonKey ||
  rawUrl.includes('your-project-ref') ||
  rawAnonKey.includes('your-supabase-anon-key');

export const isSupabaseConfigured =
  !looksLikePlaceholder && /^https?:\/\/.+/.test(rawUrl);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const supabaseUrl = rawUrl;
export const supabaseAnonKey = rawAnonKey;
