import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL ya Anon Key missing hai. Apni .env file check karein.');
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');
