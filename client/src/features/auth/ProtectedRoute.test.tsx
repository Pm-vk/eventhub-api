import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, expect, test } from 'vitest';
import { signIn, signOut, type Role } from '../../api/session';
import { ProtectedRoute } from './ProtectedRoute';

beforeEach(signOut);

function session(role: Role) {
  const claims = btoa(
    JSON.stringify({ sub: '7', role, exp: Date.now() / 1000 + 3600 }),
  );
  signIn(`header.${claims}.signature`, 'user@example.test');
}

function renderRoute(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<h1>Sign in</h1>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/events" element={<h1>Events</h1>} />
        </Route>
        <Route element={<ProtectedRoute role="ADMIN" />}>
          <Route path="/admin" element={<h1>Admin</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

test('redirects an anonymous visitor to sign in', async () => {
  renderRoute('/events');
  expect(
    await screen.findByRole('heading', { name: 'Sign in' }),
  ).toBeInTheDocument();
});

test('an authenticated member can open the events page', () => {
  session('USER');
  renderRoute('/events');
  expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument();
});

test('a USER is redirected away from the admin page', async () => {
  session('USER');
  renderRoute('/admin');
  expect(
    await screen.findByRole('heading', { name: 'Events' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Admin' }),
  ).not.toBeInTheDocument();
});

test('an ADMIN can open the admin page', () => {
  session('ADMIN');
  renderRoute('/admin');
  expect(screen.getByRole('heading', { name: 'Admin' })).toBeInTheDocument();
});
