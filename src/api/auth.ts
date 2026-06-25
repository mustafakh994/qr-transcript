import { apiFetch } from './client';
import type { AuthSession, PublicUser } from '../types';

export async function fetchSession(): Promise<AuthSession | null> {
  try {
    return await apiFetch<AuthSession>('/api/auth/me');
  } catch {
    return null;
  }
}

export async function loginRequest(
  username: string,
  password: string
): Promise<AuthSession> {
  return apiFetch<AuthSession>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function logoutRequest(): Promise<void> {
  await apiFetch('/api/auth/logout', { method: 'POST' });
}

export async function fetchUsers(): Promise<PublicUser[]> {
  return apiFetch<PublicUser[]>('/api/users');
}

export async function createUserRequest(
  username: string,
  password: string
): Promise<PublicUser> {
  return apiFetch<PublicUser>('/api/users', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function deleteUserRequest(userId: string): Promise<void> {
  await apiFetch(`/api/users/${userId}`, { method: 'DELETE' });
}

export async function changePasswordRequest(
  userId: string,
  password: string
): Promise<void> {
  await apiFetch(`/api/users/${userId}/password`, {
    method: 'PATCH',
    body: JSON.stringify({ password }),
  });
}
