import { useEffect } from 'react';
import { useAppStore } from '../store/useStore';

const INACTIVITY_TIMEOUT = 1000 * 60 * 15; // 15 mins

export function useAutoLogout() {
  const logout = useAppStore(state => state.logout);
  const currentUser = useAppStore(state => state.currentUser);

  useEffect(() => {
    if (!currentUser) return;

    let timeoutId: number;

    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        logout();
      }, INACTIVITY_TIMEOUT);
    };

    resetTimer();

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(eventName => {
      window.addEventListener(eventName, resetTimer, true);
    });

    return () => {
      window.clearTimeout(timeoutId);
      events.forEach(eventName => {
        window.removeEventListener(eventName, resetTimer, true);
      });
    };
  }, [currentUser, logout]);
}
