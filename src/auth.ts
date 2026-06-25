import type { AuthSession } from './types';
import { fetchSession, loginRequest, logoutRequest } from './api/auth';

export async function getSession(): Promise<AuthSession | null> {
  return fetchSession();
}

export async function login(
  username: string,
  password: string
): Promise<AuthSession | null> {
  try {
    return await loginRequest(username, password);
  } catch {
    return null;
  }
}

export async function logout(): Promise<void> {
  await logoutRequest();
}
