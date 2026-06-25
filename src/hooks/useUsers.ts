import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import {
  changePasswordRequest,
  createUserRequest,
  deleteUserRequest,
  fetchUsers,
} from '../api/auth';
import type { PublicUser } from '../types';

export function useUsers() {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await fetchUsers();
      setUsers(data);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addUser = useCallback(
    async (username: string, password: string) => {
      try {
        await createUserRequest(username, password);
        await refresh();
        return { ok: true as const };
      } catch (error) {
        const message =
          error instanceof ApiError
            ? error.message
            : 'تعذر إضافة المستخدم';
        return { ok: false as const, error: message };
      }
    },
    [refresh]
  );

  const removeUser = useCallback(
    async (userId: string) => {
      try {
        await deleteUserRequest(userId);
        await refresh();
        return { ok: true as const };
      } catch (error) {
        const message =
          error instanceof ApiError
            ? error.message
            : 'تعذر حذف المستخدم';
        return { ok: false as const, error: message };
      }
    },
    [refresh]
  );

  const updatePassword = useCallback(
    async (userId: string, newPassword: string) => {
      try {
        await changePasswordRequest(userId, newPassword);
        return { ok: true as const };
      } catch (error) {
        const message =
          error instanceof ApiError
            ? error.message
            : 'تعذر تحديث كلمة المرور';
        return { ok: false as const, error: message };
      }
    },
    []
  );

  return { users, loading, addUser, removeUser, updatePassword, refresh };
}
