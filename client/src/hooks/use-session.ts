import { useSyncExternalStore } from 'react';
import { getSession, subscribeToSession } from '../api/session';

export function useSession() {
  return useSyncExternalStore(subscribeToSession, getSession);
}
