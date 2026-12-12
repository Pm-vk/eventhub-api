import { useMutation } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { login, register, type Credentials } from '../../api/auth';
import { errorMessage } from '../../api/http';
import { signIn } from '../../api/session';
import { Brand } from '../../components/Brand';
import { useSession } from '../../hooks/use-session';
import { useToast } from '../../hooks/use-toast';
import './auth.css';

type FieldErrors = Partial<Record<keyof Credentials, string>>;

function validate(credentials: Credentials, isRegister: boolean): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(credentials.email))
    errors.email = 'Enter a valid email address.';
  if (!credentials.password) errors.password = 'Enter your password.';
  else if (isRegister && credentials.password.length < 8)
    errors.password = 'Use at least 8 characters.';
  else if (new TextEncoder().encode(credentials.password).length > 72)
    errors.password = 'Use a password of at most 72 bytes.';
  return errors;
}

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const session = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const notify = useToast();
  const [errors, setErrors] = useState<FieldErrors>({});
  const fallback = '/events';
  const returnTo =
    typeof location.state?.returnTo === 'string' &&
    /^\/(?!\/)/.test(location.state.returnTo)
      ? location.state.returnTo
      : fallback;
  const mutation = useMutation({
    mutationFn: async (credentials: Credentials) => {
      if (isRegister) {
        await register(credentials);
        notify('Account created. You can now sign in.');
        navigate('/login', {
          replace: true,
          state: { email: credentials.email, returnTo },
        });
      } else {
        const { token } = await login(credentials);
        signIn(token, credentials.email);
        navigate(returnTo, { replace: true });
      }
    },
  });

  if (session) return <Navigate to={returnTo} replace />;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const credentials = {
      email: String(fields.get('email') ?? '')
        .trim()
        .toLowerCase(),
      password: String(fields.get('password') ?? ''),
    };
    const next = validate(credentials, isRegister);
    setErrors(next);
    mutation.reset();
    const invalid = next.email
      ? 'email'
      : next.password
        ? 'password'
        : undefined;
    if (invalid) {
      const input = event.currentTarget.elements.namedItem(invalid);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }
    mutation.mutate(credentials);
  }

  return (
    <main className="auth-screen">
      <section className="auth-side">
        <Brand />
        <div className="auth-form">
          <h1 className="text-4xl sm:text-5xl">
            {isRegister ? 'Create an account' : 'Sign in'}
          </h1>
          <p className="mt-3 text-sm text-muted">
            {isRegister
              ? 'Find events and keep all your tickets in one place.'
              : 'Discover upcoming events and manage your tickets.'}
          </p>
          <form className="mt-8 grid gap-5" onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="auth-email">Email address</label>
              <input
                className="control"
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={
                  typeof location.state?.email === 'string'
                    ? location.state.email
                    : undefined
                }
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'auth-email-error' : undefined}
              />
              {errors.email && (
                <p className="feedback" id="auth-email-error">
                  {errors.email}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                className="control"
                id="auth-password"
                name="password"
                type="password"
                required
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? 'auth-password-error' : undefined
                }
              />
              {errors.password && (
                <p className="feedback" id="auth-password-error">
                  {errors.password}
                </p>
              )}
            </div>
            {mutation.error && (
              <p className="feedback" role="alert">
                {errorMessage(mutation.error)}
              </p>
            )}
            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={mutation.isPending}
            >
              {mutation.isPending
                ? 'Please wait…'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </form>
          <p className="mt-6 text-sm text-muted">
            {isRegister ? 'Already have an account? ' : 'New to EventHub? '}
            <Link
              className="font-extrabold text-accent-hover underline-offset-4 hover:underline"
              to={isRegister ? '/login' : '/register'}
              state={{ returnTo }}
            >
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </section>
      <div className="auth-image" aria-hidden="true" />
    </main>
  );
}
