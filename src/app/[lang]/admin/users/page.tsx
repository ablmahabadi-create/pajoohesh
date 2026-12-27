"use client";

import { FormEvent, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ALLOWED_ROLES, adminFetch } from '@/lib/admin-session';
import s from '../admin.module.css';

type User = { id: number; username: string; first_name: string; last_name: string; email: string; roles: string[]; is_active: boolean };
type Results = { results: User[]; count: number };
type NewUser = { username: string; email: string; first_name: string; last_name: string; password: string; roles: string[] };

const emptyUser: NewUser = { username: '', email: '', first_name: '', last_name: '', password: '', roles: [] };

function errorText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(errorText).filter(Boolean).join(' ');
  if (value && typeof value === 'object') return Object.entries(value).map(([key, item]) => `${key}: ${errorText(item)}`).join(' — ');
  return '';
}

export default function UsersPage() {
  const en = usePathname()?.startsWith('/en/');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Results>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<NewUser>(emptyUser);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / 10));
  function navigate(n: number) { setPage(n); setData(undefined); setFailed(false); }

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const query = new URLSearchParams({ page: String(page), page_size: '10', search });
        const response = await adminFetch(`/admin/users/?${query}`, { signal: controller.signal });
        if (!response.ok) throw Error(String(response.status));
        const value = await response.json();
        if (!controller.signal.aborted) setData(Array.isArray(value) ? { results: value, count: value.length } : value);
      } catch { if (!controller.signal.aborted) setFailed(true); }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [page, search, retry]);

  function toggleRole(role: string) {
    setForm(prev => ({ ...prev, roles: prev.roles.includes(role) ? prev.roles.filter(item => item !== role) : [...prev.roles, role] }));
  }

  async function createUser(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setNotice('');
    try {
      const response = await adminFetch('/admin/users/', { method: 'POST', body: JSON.stringify(form) });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        const detail = errorText(body?.error?.details ?? body?.detail ?? body?.error?.message ?? body ?? '');
        setFormError(detail || (en ? 'Could not create the user.' : 'ساخت کاربر ناموفق بود.'));
        return;
      }
      setNotice(en ? `User ${body?.username ?? form.username} was created.` : `کاربر ${body?.username ?? form.username} ساخته شد.`);
      setForm(emptyUser);
      setCreating(false);
      navigate(1);
      setRetry(n => n + 1);
    } catch {
      setFormError(en ? 'Could not reach the server.' : 'ارتباط با سرور برقرار نشد.');
    } finally {
      setSaving(false);
    }
  }

  return <section>
    <header className={s.pageHeader}><h1>{en ? 'Users' : 'کاربران'}</h1><p>{en ? 'Review accounts and roles.' : 'بررسی وضعیت حساب‌ها و نقش‌های کاربران'}</p></header>
    <div className={s.listToolbar}>
      <input type="search" className={s.input} aria-label={en ? 'Search users' : 'جستجوی کاربران'} placeholder={en ? 'Search users…' : 'جستجوی کاربران…'} value={search} onChange={e => { setSearch(e.target.value); navigate(1); }} />
      <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={() => { setCreating(v => !v); setFormError(''); }}>{creating ? (en ? 'Cancel' : 'بستن') : (en ? 'Add user' : 'افزودن کاربر')}</button>
    </div>
    {notice && <p className={s.success} role="status">{notice}</p>}
    {creating && <form className={s.adminCard} onSubmit={createUser}>
      <h2>{en ? 'New user' : 'کاربر جدید'}</h2>
      <label className={s.label}>{en ? 'Username' : 'نام کاربری'} *<input className={s.input} dir="ltr" required autoComplete="off" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} /></label>
      <label className={s.label}>{en ? 'Email' : 'ایمیل'}<input className={s.input} dir="ltr" type="email" autoComplete="off" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      <label className={s.label}>{en ? 'First name' : 'نام'}<input className={s.input} value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></label>
      <label className={s.label}>{en ? 'Last name' : 'نام خانوادگی'}<input className={s.input} value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></label>
      <label className={s.label}>{en ? 'Password' : 'رمز عبور'} *<input className={s.input} dir="ltr" type="password" required autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
      <fieldset className={s.fields} style={{ border: 0, padding: 0 }}>
        <legend className={s.label}>{en ? 'Roles' : 'نقش‌ها'}</legend>
        {ALLOWED_ROLES.map(role => <label key={role} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><input type="checkbox" checked={form.roles.includes(role)} onChange={() => toggleRole(role)} disabled={saving} />{role}</label>)}
      </fieldset>
      {formError && <div role="alert" className={s.error}>{formError}</div>}
      <div className={s.listToolbar}><button type="submit" className={`${s.btn} ${s.btnPrimary}`} disabled={saving}>{saving ? (en ? 'Saving…' : 'در حال ذخیره…') : (en ? 'Create user' : 'ساخت کاربر')}</button></div>
    </form>}
    {failed ? <div role="alert" className={s.error}>{en ? 'Could not load users.' : 'دریافت کاربران ناموفق بود.'} <button className={s.btn} onClick={() => { navigate(page); setRetry(n => n + 1); }}>{en ? 'Retry' : 'تلاش دوباره'}</button></div> : !data ? <p role="status">{en ? 'Loading…' : 'در حال بارگذاری…'}</p> : !data.results.length ? <p className={s.emptyState}>{en ? 'No users found.' : 'کاربری یافت نشد.'}</p> : <div className={s.adminCard}>
      <div className={s.tableWrap}><table className={s.table}>
        <thead><tr>{(en ? ['Username','Email','Roles','Status','Actions'] : ['نام کاربری','ایمیل','نقش‌ها','وضعیت','عملیات']).map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{data.results.map(user => <tr key={user.id}><td><bdi>{user.username}</bdi><div>{user.first_name} {user.last_name}</div></td><td dir="ltr">{user.email || '—'}</td><td>{user.roles.join(', ') || '—'}</td><td>{user.is_active ? (en ? 'Active' : 'فعال') : (en ? 'Inactive' : 'غیرفعال')}</td><td><Link className={s.btn} href={`/${en ? 'en' : 'fa'}/admin/users/${user.id}`}>{en ? 'Details' : 'جزئیات'}</Link></td></tr>)}</tbody>
      </table></div>
      {pages > 1 && <nav className={s.pagination} aria-label={en ? 'User pages' : 'صفحه‌بندی کاربران'}><button className={s.btn} disabled={page <= 1} onClick={() => navigate(page - 1)}>{en ? 'Previous' : 'قبلی'}</button><bdi>{page} / {pages}</bdi><button className={s.btn} disabled={page >= pages} onClick={() => navigate(page + 1)}>{en ? 'Next' : 'بعدی'}</button></nav>}
    </div>}
  </section>;
}
