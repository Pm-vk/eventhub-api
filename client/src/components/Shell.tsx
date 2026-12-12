import { Compass, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { signOut } from '../api/session';
import { useSession } from '../hooks/use-session';
import { Brand } from './Brand';
import './shell.css';

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'nav-link active' : 'nav-link';

export function Shell() {
  const session = useSession();

  return (
    <>
      <a className="sr-only focus:not-sr-only" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <div className="shell header-inner">
          <Brand />
          <nav className="site-nav" aria-label="Main navigation">
            <NavLink to="/events" className={navClass}>
              <Compass size={17} aria-hidden="true" /> Events
            </NavLink>
            <NavLink to="/bookings" className={navClass}>
              <Ticket size={17} aria-hidden="true" /> My bookings
            </NavLink>
            {session?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navClass}>
                <ShieldCheck size={17} aria-hidden="true" /> Admin
              </NavLink>
            )}
          </nav>
          {session && (
            <div className="account">
              <div className="account-details">
                <span className="account-name" title={session.email}>
                  {session.email ?? `Member #${session.userId}`}
                </span>
                <span className="account-role">
                  {session.role === 'ADMIN' ? 'Admin' : 'Member'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary signout"
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
