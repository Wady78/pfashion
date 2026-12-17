/* ============================================================
   pfashion — Supabase Configuration
   Replace SUPABASE_URL and SUPABASE_ANON_KEY with your own
   project credentials from: Supabase Dashboard → Settings → API
   ============================================================ */

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://aoyrjpfwdbkgvxvqezue.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_k1BZA5CmGf-h5RJIMLLzbg_3kED6XQt';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);