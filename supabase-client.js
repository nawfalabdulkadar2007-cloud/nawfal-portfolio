import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://ntlypitvlmlctofvwsye.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_XK327isvjGBMSKNnfTNCCg_XtLkEAlj';

/**
 * Create a Supabase v2 client using public frontend credentials only.
 * Public portfolio passes { persistSession: false }; admin dashboard passes { persistSession: true }.
 */
export function createPortfolioClient(options = {}) {
  const persist = Boolean(options.persistSession);
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: persist,
      autoRefreshToken: persist,
      detectSessionInUrl: persist
    }
  });
}

/**
 * Resolve a Storage path or external URL to a usable public asset URL.
 */
export function resolveBucketUrl(client, bucket, val, fallback = '') {
  if (!val) return fallback;
  if (/^https?:\/\//i.test(val) || val.startsWith('assets/')) return val;
  const { data } = client.storage.from(bucket).getPublicUrl(val);
  return (data && data.publicUrl) ? data.publicUrl : fallback;
}
