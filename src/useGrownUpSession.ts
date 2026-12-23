import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { locked, nextSession, timeLeft, type SessionEvent } from './grown-up-session';

export function useGrownUpSession() {
  const [session, setSession] = useState(locked);
  const send = useCallback((event: SessionEvent) => setSession(current => nextSession(current, event, Date.now())), []);
  useEffect(() => {
    if (session.state !== 'open') return;
    const timer = setTimeout(() => send('lock'), timeLeft(session, Date.now()));
    // iPhones report "inactive" for a share sheet or a notification. Only leaving Sprout counts.
    const app = AppState.addEventListener('change', state => { if (state === 'background') send('away'); });
    return () => { clearTimeout(timer); app.remove(); };
  }, [session, send]);
  return { session, send };
}
