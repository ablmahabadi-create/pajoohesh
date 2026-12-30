"use client";

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { MoreHorizontal, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/admin/metronic/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/admin/metronic/ui/sheet';
import { ALLOWED_ROLES, adminFetch } from '@/lib/admin-session';
import { useAdminAccess } from '@/components/admin/AdminAccessContext';
import s from '../admin.module.css';
import u from './users.module.css';

type User = { id: number; username: string; first_name: string; last_name: string; email: string; roles: string[]; is_active: boolean; last_login: string | null };
type Results = { results: User[]; count: number };
type Column = 'roles' | 'status' | 'last_login';
type View = { role: string; status: string; ordering: string; columns: Column[]; compact: boolean };
type BatchAction = 'activate' | 'deactivate';
type BatchItem = { id: number; status: 'eligible' | 'updated' | 'unchanged' | 'forbidden' | 'not_found' | 'error' };
const defaultView: View = { role: '', status: '', ordering: 'id', columns: ['roles', 'status', 'last_login'], compact: false };
let returnState: { page: number; view: View } = { page: 1, view: defaultView };

export default function UsersPage() {
  const en = usePathname()?.startsWith('/en/');
  const { caps } = useAdminAccess();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(() => returnState.page);
  const [view, setView] = useState<View>(() => returnState.view);
  const [selected, setSelected] = useState<User | null>(null);
  const [selection, setSelection] = useState<number[]>([]);
  const [batchAction, setBatchAction] = useState<BatchAction>('deactivate');
  const [batchResult, setBatchResult] = useState<BatchItem[] | null>(null);
  const [batchPhase, setBatchPhase] = useState<'preview' | 'result'>('preview');
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchError, setBatchError] = useState('');
  const [batchUncertain, setBatchUncertain] = useState(false);
  const batchLock = useRef(false);
  const batchGeneration = useRef(0);
  const [savedNotice, setSavedNotice] = useState('');
  const requestSequence = useRef(0);
  const drawerTrigger = useRef<HTMLButtonElement | null>(null);
  const [data, setData] = useState<Results>();
  const [failed, setFailed] = useState<'error' | 'denied' | null>(null);
  const [retry, setRetry] = useState(0);
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / 10));
  function clearSelection() { batchGeneration.current++; setSelection([]); setBatchResult(null); if (!batchUncertain) setBatchError(''); }
  function navigate(n: number) { clearSelection(); requestSequence.current++; returnState = { ...returnState, page: n }; setPage(n); setData(undefined); setFailed(null); }
  function updateView(patch: Partial<View>, resetPage = true) {
    if (resetPage) { clearSelection(); requestSequence.current++; }
    const next = { ...view, ...patch };
    returnState = { ...returnState, view: next, page: resetPage ? 1 : page };
    setView(next);
    if (resetPage) setPage(1);
    if (resetPage) { setData(undefined); setFailed(null); setRetry(value => value + 1); }
  }
  function saveView() {
    try { localStorage.setItem('gitira-admin-users-view', JSON.stringify(view)); setSavedNotice(en ? 'View saved.' : 'نما ذخیره شد.'); }
    catch { setSavedNotice(en ? 'Could not save the view.' : 'ذخیره نما ممکن نشد.'); }
  }
  function loadView() {
    try {
      const saved = JSON.parse(localStorage.getItem('gitira-admin-users-view') || 'null');
      if (!saved || !Array.isArray(saved.columns)) throw new Error('Missing view');
      const columns: Column[] = saved.columns.filter((value: unknown): value is Column => ['roles', 'status', 'last_login'].includes(String(value)));
      updateView({ role: ALLOWED_ROLES.includes(saved.role) ? saved.role : '', status: ['true', 'false'].includes(saved.status) ? saved.status : '', ordering: ['id', '-id', 'username', '-username', 'date_joined', '-date_joined', 'last_login', '-last_login'].includes(saved.ordering) ? saved.ordering : 'id', columns, compact: saved.compact === true });
      setSavedNotice(en ? 'Saved view applied.' : 'نمای ذخیره‌شده اعمال شد.');
    } catch { setSavedNotice(en ? 'No saved view is available.' : 'نمای ذخیره‌شده‌ای در دسترس نیست.'); }
  }

  useEffect(() => {
    const controller = new AbortController();
    const sequence = ++requestSequence.current;
    const timer = window.setTimeout(async () => {
      try {
        const query = new URLSearchParams({ page: String(page), page_size: '10' });
        if (view.role) query.set('groups__name', view.role);
        if (view.status) query.set('is_active', view.status);
        query.set('ordering', view.ordering);
        const response = await adminFetch(`/admin/users/?${query}`, { signal: controller.signal });
        if (!response.ok) throw response.status;
        const value = await response.json();
        if (!controller.signal.aborted && sequence === requestSequence.current) {
          if (!value || !Array.isArray(value.results) || typeof value.count !== 'number') throw new Error('Invalid response');
          setData(value);
        }
      } catch (error) { if (!controller.signal.aborted && sequence === requestSequence.current) setFailed(error === 403 ? 'denied' : 'error'); }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [page, retry, view.role, view.status, view.ordering]);

  const visibleUsers = data?.results.filter(user => [user.username, user.first_name, user.last_name, user.email].some(value => (value || '').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))) ?? [];

  function toggleSelection(id: number) { batchGeneration.current++; setBatchResult(null); setBatchError(''); setSelection(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]); }
  async function runBatch(preview: boolean) {
    if (!caps.isAdmin || batchLock.current || batchUncertain || !selection.length) return;
    if (!preview && (!batchResult?.some(item => item.status === 'eligible') || !window.confirm(en ? `Confirm ${batchAction} for ${selection.length} selected accounts? The server will check each account again.` : `عملیات ${batchAction === 'activate' ? 'فعال‌سازی' : 'غیرفعال‌سازی'} برای ${selection.length} حساب انتخاب‌شده تأیید شود؟ سرور دوباره هر حساب را بررسی می‌کند.`))) return;
    const generation = batchGeneration.current;
    batchLock.current = true; setBatchBusy(true); setBatchError('');
    try {
      const response = await adminFetch('/admin/users/bulk-status/', { method: 'POST', body: JSON.stringify({ ids: selection, action: batchAction, preview }) });
      if (!response.ok) { if (!preview && response.status >= 500) setBatchUncertain(true); throw new Error('request'); }
      const body = await response.json();
      const validStatuses = preview ? ['eligible', 'unchanged', 'forbidden', 'not_found', 'error'] : ['updated', 'unchanged', 'forbidden', 'not_found', 'error'];
      if (!Array.isArray(body.results) || body.results.length !== selection.length || body.results.some((item: BatchItem, index: number) => item.id !== selection[index] || !validStatuses.includes(item.status))) { if (!preview) setBatchUncertain(true); throw new Error('response'); }
      if (preview && generation !== batchGeneration.current) return;
      setBatchResult(body.results); setBatchPhase(preview ? 'preview' : 'result');
      if (!preview) { setSelection([]); requestSequence.current++; setData(undefined); setRetry(value => value + 1); }
    } catch { if (!preview || generation === batchGeneration.current) { if (!preview) setBatchUncertain(true); setBatchError(preview ? (en ? 'Preview failed. Try again.' : 'دریافت پیش‌نمایش ناموفق بود؛ دوباره تلاش کنید.') : (en ? 'The result is unknown. Reload the directory before trying again.' : 'نتیجه مشخص نیست؛ پیش از تلاش دوباره فهرست را بازخوانی کنید.')); } }
    finally { batchLock.current = false; setBatchBusy(false); }
  }
  function batchStatus(status: BatchItem['status']) { const labels = { eligible: en ? 'Can proceed' : 'مجاز', updated: en ? 'Updated' : 'انجام شد', unchanged: en ? 'Already in this state' : 'بدون تغییر', forbidden: en ? 'Not permitted' : 'غیرمجاز', not_found: en ? 'Not found' : 'یافت نشد', error: en ? 'Failed' : 'ناموفق' }; return labels[status]; }

  return <section className={u.users}>
    <div className={u.intro}><div><p>{en ? 'Manage accounts, roles and access from one place.' : 'حساب‌ها، نقش‌ها و وضعیت دسترسی را بررسی و مدیریت کنید.'}</p></div>
      {caps.isAdmin && <Link className={u.primary} href={`/${en ? 'en' : 'fa'}/admin/users/new`}><Plus size={18} aria-hidden />{en ? 'Add user' : 'افزودن کاربر'}</Link>}
    </div>
    <div className={u.directory}>
      <div className={u.directoryHeader}><div><h2>{en ? 'User directory' : 'فهرست کاربران'}</h2><p>{data ? (en ? `${new Intl.NumberFormat('en').format(data.count)} matching accounts` : `${new Intl.NumberFormat('fa').format(data.count)} حساب مطابق فیلتر`) : (en ? 'Accounts and access' : 'حساب‌ها و دسترسی')}</p></div><button type="button" className={u.density} aria-pressed={view.compact} onClick={() => updateView({ compact: !view.compact }, false)}><SlidersHorizontal size={16} aria-hidden />{view.compact ? (en ? 'Comfortable' : 'نمای عادی') : (en ? 'Compact' : 'نمای فشرده')}</button></div>
      <div className={u.filters}>
        <label className={u.search}><Search size={18} aria-hidden /><span className={u.srOnly}>{en ? 'Search users on this page' : 'جستجوی کاربران همین صفحه'}</span><input type="search" placeholder={en ? 'Search this page…' : 'جست‌وجو در همین صفحه…'} value={search} onChange={e => { clearSelection(); setSearch(e.target.value); }} /></label>
        <p className={u.searchHint}>{en ? 'Quick search applies to the current page only.' : 'جست‌وجوی سریع فقط در کاربران همین صفحه انجام می‌شود.'}</p>
        <div className={u.controls}>
          <label>{en ? 'Role' : 'نقش'}<select value={view.role} onChange={e => updateView({ role: e.target.value })}><option value="">{en ? 'All roles' : 'همه نقش‌ها'}</option>{ALLOWED_ROLES.map(role => <option value={role} key={role}>{role}</option>)}</select></label>
          <label>{en ? 'Status' : 'وضعیت'}<select value={view.status} onChange={e => updateView({ status: e.target.value })}><option value="">{en ? 'All statuses' : 'همه وضعیت‌ها'}</option><option value="true">{en ? 'Active' : 'فعال'}</option><option value="false">{en ? 'Inactive' : 'غیرفعال'}</option></select></label>
          <label>{en ? 'Sort' : 'مرتب‌سازی'}<select value={view.ordering} onChange={e => updateView({ ordering: e.target.value })}><option value="id">{en ? 'ID ascending' : 'شناسه صعودی'}</option><option value="-id">{en ? 'ID descending' : 'شناسه نزولی'}</option><option value="username">{en ? 'Username A–Z' : 'نام کاربری صعودی'}</option><option value="-username">{en ? 'Username Z–A' : 'نام کاربری نزولی'}</option><option value="-date_joined">{en ? 'Newest accounts' : 'تازه‌ترین حساب‌ها'}</option><option value="-last_login">{en ? 'Last sign-in' : 'آخرین ورود'}</option></select></label>
          <details className={u.columnPicker}><summary>{en ? 'Columns' : 'ستون‌ها'}</summary>{(['roles', 'status', 'last_login'] as Column[]).map(column => <label key={column}><input type="checkbox" checked={view.columns.includes(column)} onChange={e => updateView({ columns: e.target.checked ? [...view.columns, column] : view.columns.filter(item => item !== column) }, false)} />{column === 'roles' ? (en ? 'Roles' : 'نقش‌ها') : column === 'status' ? (en ? 'Status' : 'وضعیت') : (en ? 'Last sign-in' : 'آخرین ورود')}</label>)}</details>
          <button type="button" className={u.density} onClick={saveView}>{en ? 'Save view' : 'ذخیره نما'}</button><button type="button" className={u.density} onClick={loadView}>{en ? 'Load view' : 'بازیابی نما'}</button>
        </div>
        {savedNotice && <p role="status">{savedNotice}</p>}
        {(view.role || view.status) && <div className={u.chips}>{view.role && <button type="button" onClick={() => updateView({role:''})}>{en ? 'Role' : 'نقش'}: {view.role} ×</button>}{view.status && <button type="button" onClick={() => updateView({status:''})}>{view.status === 'true' ? (en ? 'Active' : 'فعال') : (en ? 'Inactive' : 'غیرفعال')} ×</button>}</div>}
      </div>
    {batchError && <p role="alert" className={u.state}>{batchError}</p>}
    {batchResult && <section className={u.batchResults} aria-live="polite"><h3>{batchPhase === 'preview' ? (en ? 'Review eligibility' : 'مرور موارد مجاز و ردشده') : (en ? 'Results by account' : 'نتیجه هر حساب')}</h3><ul>{batchResult.map(item => <li key={item.id}><bdi>{item.id}</bdi> — {batchStatus(item.status)}</li>)}</ul></section>}
    {failed ? <div role="alert" className={u.state}>{failed === 'denied' ? (en ? 'You do not have access to the user directory.' : 'به فهرست کاربران دسترسی ندارید.') : (en ? 'Could not load users.' : 'دریافت کاربران ناموفق بود.')} {failed === 'error' && <button className={s.btn} onClick={() => { navigate(page); setRetry(n => n + 1); }}>{en ? 'Retry' : 'تلاش دوباره'}</button>}</div> : !data ? <p className={u.state} role="status">{en ? 'Loading users…' : 'در حال بارگذاری کاربران…'}</p> : <>
      {!visibleUsers.length && <p className={u.state}>{search ? (en ? 'No matching users on this page.' : 'در این صفحه کاربری با جست‌وجوی شما پیدا نشد.') : (en ? 'No users match these filters.' : 'کاربری با این فیلترها یافت نشد.')}</p>}
      {caps.isAdmin && visibleUsers.length > 0 && <label className={u.selectAll}><input type="checkbox" checked={selection.length === visibleUsers.length} disabled={batchBusy || batchUncertain} onChange={event => { batchGeneration.current++; setBatchResult(null); setBatchError(''); setSelection(event.target.checked ? visibleUsers.map(user => user.id) : []); }} />{en ? 'Select all visible users on this page' : 'انتخاب همه کاربران نمایش‌داده‌شده در همین صفحه'}</label>}
      <div className={u.tableWrap}><table className={`${u.table} ${view.compact ? u.compact : ''}`}>
        <thead><tr><th>{en?'User':'کاربر'}</th>{view.columns.includes('roles')&&<th>{en?'Roles':'نقش‌ها'}</th>}{view.columns.includes('status')&&<th>{en?'Status':'وضعیت'}</th>}{view.columns.includes('last_login')&&<th>{en?'Last sign-in':'آخرین ورود'}</th>}<th>{en?'Actions':'عملیات'}</th></tr></thead>
        <tbody>{visibleUsers.map(user => { const name = [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || user.username; const href = `/${en ? 'en' : 'fa'}/admin/users/${user.id}`; const lastLogin = user.last_login && !Number.isNaN(Date.parse(user.last_login)) ? new Intl.DateTimeFormat(en ? 'en-GB' : 'fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(user.last_login)) : (en ? 'Not available' : 'در دسترس نیست'); return <tr key={user.id}><td><div className={u.identity}>{caps.isAdmin && <input type="checkbox" checked={selection.includes(user.id)} disabled={batchBusy || batchUncertain} onChange={() => toggleSelection(user.id)} aria-label={en ? `Select ${name}` : `انتخاب ${name}`} />}<span className={u.avatar} aria-hidden>{Array.from(name)[0]?.toLocaleUpperCase()}</span><div><Link href={href} className={u.name} dir="auto">{name}</Link><span className={u.secondary} dir="ltr">{user.email || user.username}</span></div></div></td>{view.columns.includes('roles')&&<td><span dir="auto">{user.roles.join(en ? ', ' : '، ') || '—'}</span></td>}{view.columns.includes('status')&&<td><span className={user.is_active ? u.active : u.inactive}>{user.is_active ? (en ? 'Active' : 'فعال') : (en ? 'Inactive' : 'غیرفعال')}</span></td>}{view.columns.includes('last_login')&&<td className={u.timestamp}>{lastLogin}</td>}<td><button type="button" className={u.density} onClick={e=>{drawerTrigger.current=e.currentTarget;setSelected(user)}}>{en?'Quick review':'بازبینی سریع'}</button><DropdownMenu><DropdownMenuTrigger asChild><button type="button" className={u.rowButton} aria-label={en ? `Actions for ${name}` : `عملیات ${name}`}><MoreHorizontal size={20} aria-hidden /></button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem asChild><Link href={href}>{en ? 'View user details' : 'مشاهده پرونده کاربر'}</Link></DropdownMenuItem></DropdownMenuContent></DropdownMenu></td></tr>; })}</tbody>
      </table></div>
      <div className={u.mobileCards}>{visibleUsers.map(user => { const name=[user.first_name,user.last_name].filter(Boolean).join(' ').trim()||user.username; return <article className={u.mobileCard} key={user.id}><div className={u.identity}>{caps.isAdmin && <input type="checkbox" checked={selection.includes(user.id)} disabled={batchBusy || batchUncertain} onChange={() => toggleSelection(user.id)} aria-label={en ? `Select ${name}` : `انتخاب ${name}`} />}<span className={u.avatar} aria-hidden>{Array.from(name)[0]?.toLocaleUpperCase()}</span><div><strong dir="auto">{name}</strong><span className={u.secondary} dir="ltr">{user.email || user.username}</span></div></div><p>{user.roles.join(en?', ':'، ') || '—'} · {user.is_active?(en?'Active':'فعال'):(en?'Inactive':'غیرفعال')}</p><button type="button" className={u.density} onClick={e=>{drawerTrigger.current=e.currentTarget;setSelected(user)}}>{en?'Quick review':'بازبینی سریع'}</button></article>})}</div>
      {pages > 1 && <nav className={s.pagination} aria-label={en ? 'User pages' : 'صفحه‌بندی کاربران'}><button className={s.btn} disabled={page <= 1} onClick={() => navigate(page - 1)}>{en ? 'Previous' : 'قبلی'}</button><bdi>{page} / {pages}</bdi><button className={s.btn} disabled={page >= pages} onClick={() => navigate(page + 1)}>{en ? 'Next' : 'بعدی'}</button></nav>}
    </>}
    </div>
    {selection.length > 0 && <div className={u.batchBar}><strong>{new Intl.NumberFormat(en ? 'en' : 'fa').format(selection.length)} {en ? 'selected on this page' : 'انتخاب‌شده از همین صفحه'}</strong><label>{en ? 'Action' : 'عملیات'} <select value={batchAction} disabled={batchBusy || batchUncertain} onChange={event => { setBatchAction(event.target.value as BatchAction); setBatchResult(null); setBatchPhase('preview'); }}>{en ? <><option value="deactivate">Deactivate</option><option value="activate">Activate</option></> : <><option value="deactivate">غیرفعال‌سازی</option><option value="activate">فعال‌سازی</option></>}</select></label><button type="button" className={u.density} disabled={batchBusy} onClick={clearSelection}>{en ? 'Clear' : 'لغو انتخاب'}</button><button type="button" className={u.density} disabled={batchBusy || batchUncertain} onClick={() => void runBatch(true)}>{en ? 'Review' : 'مرور'}</button>{batchResult && batchPhase === 'preview' && <button type="button" className={u.primary} disabled={batchBusy || batchUncertain || !batchResult.some(item => item.status === 'eligible')} onClick={() => void runBatch(false)}>{en ? 'Confirm action' : 'تأیید عملیات'}</button>}</div>}
    <Sheet open={selected !== null} onOpenChange={open=>{if(!open)setSelected(null)}}><SheetContent onCloseAutoFocus={event=>{event.preventDefault();drawerTrigger.current?.focus()}}><SheetHeader><SheetTitle>{en?'Quick review':'بازبینی سریع'}</SheetTitle><SheetDescription>{en?'Account information from the current results.':'اطلاعات حساب از نتایج فعلی.'}</SheetDescription></SheetHeader>{selected&&<div className={u.review}><strong dir="auto">{[selected.first_name,selected.last_name].filter(Boolean).join(' ')||selected.username}</strong><p dir="ltr">{selected.email || selected.username}</p><p>{en?'Roles: ':'نقش‌ها: '}{selected.roles.join(en?', ':'، ')||'—'}</p><p>{en?'Status: ':'وضعیت: '}{selected.is_active?(en?'Active':'فعال'):(en?'Inactive':'غیرفعال')}</p><Link className={u.primary} href={`/${en?'en':'fa'}/admin/users/${selected.id}`}>{en?'Open full profile':'باز کردن پرونده کامل'}</Link></div>}</SheetContent></Sheet>
  </section>;
}
