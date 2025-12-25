import { createClient } from '@supabase/supabase-js';

// Replace these with your actual Supabase URL and Key
const SUPABASE_URL = 'https://hzkvilppyljwieaokiqp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_YiddZMhi00ZZxB0JBfhgZw_pl-X5Kxa'; // Use Publishable Key for client-side
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || 'sb_secret_wbM6EnYKuwzcKaeU1H9qEQ_dYVuEtHF'; // Use Secret Key for server-side/scripts only

// Client for Frontend (limited permissions if RLS is strict)
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Client for Backend Scripts / Admin (Bypass RLS)
// usage: import { supabaseAdmin } from '@/lib/supabase';
export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY);
