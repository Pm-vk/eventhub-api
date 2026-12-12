import { apiOrigin } from './api-origin';
import { getSession, signOut } from './session';


export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
};

function apiError(status: number, payload: unknown) {
  if (payload && typeof payload === 'object' && 'error' in payload) {
    const error = payload.error;
    if (error && typeof error === 'object' && 'code' in error && 'message' in error) {
      if (typeof error.code === 'string' && typeof error.message === 'string') {
        return new ApiError(status, error.code, error.message);
      }
    }
  }
  return new ApiError(status, 'REQUEST_FAILED', `Request failed (${status}). Please try again.`);
}

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, auth = true, signal }: RequestOptions = {},
): Promise<T> {
  const baseUrl = apiOrigin(import.meta.env.VITE_API_URL);
  const token = auth ? getSession()?.token : undefined;
  const headers = new Headers({ Accept: 'application/json' });
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method, signal, headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('The API is unreachable. Check your connection and try again.', { cause: error });
  }

  if (response.status === 401 && token && getSession()?.token === token) signOut();

  const payload: unknown = response.status === 204
    ? undefined
    : await response.json().catch(() => undefined);
  if (!response.ok) throw apiError(response.status, payload);
  if (response.status !== 204 && payload === undefined) {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'The API returned an unexpected response.');
  }
  return payload as T;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
