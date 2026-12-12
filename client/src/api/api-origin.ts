export function apiOrigin(rawValue: string | undefined) {
  const value = rawValue?.trim().replace(/\/$/, '');
  if (!value) {
    throw new Error(
      'Set VITE_API_URL to the API origin in the build environment or client/.env.',
    );
  }

  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.origin !== value
  ) {
    throw new Error('VITE_API_URL must be an HTTP(S) origin without a path.');
  }

  return url.origin;
}
