import { useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAppStore } from '../store/useStore';

export function useRealtimeSync() {
  const { pullFromCloud, currentUser, handleRealtimeSyncEvent } = useAppStore();
  const hasPulled = useRef(false);
  const pullTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured() || !currentUser) return;

    // Pull from cloud once on app startup
    if (!hasPulled.current) {
      hasPulled.current = true;
      pullFromCloud().catch(err => console.warn("Initial pull error (network):", err));
    }

    // Subscribe to any changes across the public schema
    const channel = supabase.channel('schema-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public' },
        (payload) => {
           console.log('Realtime change received!', payload);
           
           if (payload.eventType === 'DELETE' || payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
             handleRealtimeSyncEvent(payload.table, payload.eventType, payload.new, payload.old);
           }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pullFromCloud, currentUser]);
}
