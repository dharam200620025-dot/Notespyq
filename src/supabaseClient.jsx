import { createClient } from '@supabase/supabase-js';

// Purane saved Supabase auth tokens ko localStorage aur sessionStorage se turant saaf karein
export const purgeStoredAuthTokens = () => {
  try {
    if (typeof window === 'undefined') return;
    [window.localStorage, window.sessionStorage].forEach((store) => {
      if (!store) return;
      Object.keys(store).forEach((key) => {
        if (key.startsWith('sb-') || key.includes('supabase.auth')) {
          store.removeItem(key);
        }
      });
    });
  } catch {
    // Restricted browser storage mode ignore
  }
};

if (typeof window !== 'undefined') {
  purgeStoredAuthTokens();
}

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const validUrl = rawUrl.startsWith('http') ? rawUrl : 'https://placeholder.supabase.co';
const validKey = rawKey || 'placeholder-anon-key';

// Security: persistSession: false -> Session sirf RAM (memory) mein rahega.
// Browser refresh, tab close, ya restart hote hi Admin 100% auto-logout ho jayega.
export const supabase = createClient(validUrl, validKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});
