export type Role = 'ADMIN' | 'USER';

export type Session = {
  token: string;
  userId: number;
  role: Role;
  email?: string;
};

const storageKey = 'eventhub.session';
const subscribers = new Set<() => void>();

function sessionFromToken(token: string, email?: string): Session | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(payload));
    const userId = Number(claims.sub);
    if (
      !Number.isSafeInteger(userId) || userId < 1 ||
      (claims.role !== 'USER' && claims.role !== 'ADMIN') ||
      typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()
    ) {
      return null;
    }
    return { token, userId, role: claims.role, email };
  } catch {
    return null;
  }
}

function restoreSession(): Session | null {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return null;
    const { token, email } = JSON.parse(saved);
    return typeof token === 'string'
      ? sessionFromToken(token, typeof email === 'string' ? email : undefined)
      : null;
  } catch {
    return null;
  }
}

// localStorage survives reloads but is readable by injected JS. An httpOnly cookie
// would keep the token out of JS and require a server-side cookie/CSRF design.
let session = restoreSession();

export function getSession() {
  return session;
}

export function subscribeToSession(listener: () => void) {
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}

function publish(next: Session | null) {
  session = next;
  try {
    if (next) localStorage.setItem(storageKey, JSON.stringify({ token: next.token, email: next.email }));
    else localStorage.removeItem(storageKey);
  } catch {
    // The in-memory session still works when storage is blocked.
  }
  subscribers.forEach((listener) => listener());
}

export function signIn(token: string, email?: string) {
  const next = sessionFromToken(token, email);
  if (!next) throw new Error('The server returned an invalid session.');
  publish(next);
}

export function signOut() {
  if (session) publish(null);
}
