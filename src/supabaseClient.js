import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const validUrl = rawUrl.startsWith('http') ? rawUrl : 'https://placeholder.supabase.co';
const validKey = rawKey || 'placeholder-anon-key';

export const supabase = createClient(validUrl, validKey);

