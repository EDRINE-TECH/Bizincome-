import { useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAppStore } from '../store/useStore';

export function useRealtimeSync() {
  const { pullFromCloud, currentUser } = useAppStore();

  useEffect(() => {
    if (!isSupabaseConfigured() || !currentUser) return;

    // Disabled aggressive Realtime full-pull sync to prevent lag and infinite loops.
    // Sync will happen on startup/login and can be triggered manually.

    return () => {
      // Cleanup
    };
  }, [pullFromCloud, currentUser]);
}
