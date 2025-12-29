import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Client-side (respects row-level security)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
