import { useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAppStore } from '../store/useStore';

export function useRealtimeSync() {
  const { pullFromCloud, currentUser } = useAppStore();

  useEffect(() => {
    if (!isSupabaseConfigured() || !currentUser) return;

    let timeoutId: any;
    
    // Setting up the realtime channel
    const channel = supabase
      .channel('app-global-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public' },
        (payload) => {
          console.log('[Realtime] Database change detected, pulling fresh data...', payload);
          // Debounce the pull to avoid spamming the backend when many records sync
          if (timeoutId) clearTimeout(timeoutId);
          timeoutId = setTimeout(() => {
             pullFromCloud();
          }, 3000);
        }
      )
      .subscribe((status) => {
        console.log('[Realtime] Subscription status:', status);
      });

    return () => {
      supabase.removeChannel(channel);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [pullFromCloud, currentUser]);
}
