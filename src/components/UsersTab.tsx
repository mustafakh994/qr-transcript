import { FormEvent, useState } from 'react';
import type { PublicUser } from '../types';

interface Props {
  users: PublicUser[];
  currentUserId: string;
  onAddUser: (
    username: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onRemoveUser: (
    userId: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onChangePassword: (
    userId: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}

export default function UsersTab({
  users,
  currentUserId,
  onAddUser,
  onRemoveUser,
  onChangePassword,
}: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [passwordEdits, setPasswordEdits] = useState<Record<string, string>>({});

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const result = await onAddUser(username, password);
    if (result.ok) {
      setUsername('');
      setPassword('');
      setSuccess('تم إضافة المستخدم بنجاح');
    } else {
      setError(result.error);
    }
  };

  const handleChangePassword = async (userId: string) => {
    setError(null);
    setSuccess(null);
    const newPassword = passwordEdits[userId]?.trim();
    if (!newPassword) {
      setError('يرجى إدخال كلمة مرور جديدة');
      return;
    }

    const result = await onChangePassword(userId, newPassword);
    if (result.ok) {
      setPasswordEdits((prev) => ({ ...prev, [userId]: '' }));
      setSuccess('تم تحديث كلمة المرور');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="users-page">
      <div className="catalog-intro card">
        <div className="card-brand">
          <img src="/logo.png" alt="" className="card-brand-logo" aria-hidden="true" />
          <div>
            <h2>إدارة المستخدمين</h2>
            <p className="hint catalog-intro-text">
              أضف مستخدمين جدد أو غيّر كلمات المرور. كل مستخدم يمكنه
              تسجيل الدخول واستخدام النظام.
            </p>
          </div>
        </div>
        <div className="catalog-stats">
          <span className="stat-badge">{users.length} مستخدم</span>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <section className="card">
        <h3 className="section-title">إضافة مستخدم جديد</h3>
        <form className="add-user-form" onSubmit={handleAdd}>
          <div className="field-row">
            <div className="field">
              <label htmlFor="newUsername">اسم المستخدم</label>
              <input
                id="newUsername"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="مثال: ahmad"
              />
            </div>
            <div className="field">
              <label htmlFor="newPassword">كلمة المرور</label>
              <input
                id="newPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="4 أحرف على الأقل"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">
            + إضافة مستخدم
          </button>
        </form>
      </section>

      <section className="card">
        <h3 className="section-title">المستخدمون الحاليون</h3>
        <ul className="users-list">
          {users.map((user) => (
            <li key={user.id} className="user-item">
              <div className="user-item-main">
                <span className="user-name">{user.username}</span>
                {user.id === currentUserId && (
                  <span className="user-badge">أنت</span>
                )}
              </div>

              <div className="user-password-row">
                <input
                  type="password"
                  placeholder="كلمة مرور جديدة"
                  value={passwordEdits[user.id] ?? ''}
                  onChange={(e) =>
                    setPasswordEdits((prev) => ({
                      ...prev,
                      [user.id]: e.target.value,
                    }))
                  }
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleChangePassword(user.id)}
                >
                  تحديث
                </button>
              </div>

              <button
                type="button"
                className="btn-icon user-delete"
                disabled={user.id === currentUserId}
                onClick={async () => {
                  if (
                    confirm(`هل تريد حذف المستخدم "${user.username}"؟`)
                  ) {
                    const result = await onRemoveUser(user.id);
                    if (!result.ok) setError(result.error);
                    else setSuccess('تم حذف المستخدم');
                  }
                }}
                title={
                  user.id === currentUserId
                    ? 'لا يمكنك حذف حسابك'
                    : 'حذف المستخدم'
                }
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
