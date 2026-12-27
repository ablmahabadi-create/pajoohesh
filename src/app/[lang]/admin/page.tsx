"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Users,History,Files,Inbox} from 'lucide-react';
import {adminFetch} from '@/lib/admin-session';
import s from './admin.module.css';

type CountKey='users'|'active_users'|'opportunities'|'conferences'|'research_needs'|'organizations'|'audit_logs';
type Analytics={counts:Record<CountKey,number>};

const cards = [
 ['users','کاربران','Users','/admin/users/', Users,'users'],
 ['content','فرصت‌ها','Opportunities','/editorial/opportunities/',Files,'opportunities'],
 ['inbox','پیشنهاد فرصت','Suggestions','/editorial/submissions/',Inbox,''],
 ['audit','فعالیت‌ها','Audit events','/editorial/audit-logs/',History,'audit_logs'],
] as const;

const summary: readonly [CountKey,string,string][] = [
 ['conferences','همایش‌ها','Conferences'],
 ['research_needs','نیازهای پژوهشی','Research needs'],
 ['organizations','سازمان‌ها','Organizations'],
 ['active_users','کاربران فعال','Active users'],
];

export default function Dashboard(){
 const en=usePathname()?.startsWith('/en/');
 const [counts,setCounts]=useState<Record<string,number|'—'>>({});
 useEffect(()=>{let active=true;
  (async()=>{
   let analytics:Analytics|undefined;
   try{const r=await adminFetch('/admin/dashboard/analytics/');if(r.ok)analytics=await r.json()}catch{/* Shown as unavailable below. */}
   let inbox:'—'|number|undefined;
   try{const r=await adminFetch('/editorial/submissions/?page_size=1');if(r.ok)inbox=(await r.json()).count??'—'}catch{/* Shown as unavailable below. */}
   if(!active)return;
   const next:Record<string,number|'—'>={};
   for(const [, , , , , key] of cards){if(key)next[key]=analytics?analytics.counts[key]??'—':'—'}
   for(const [key] of summary)next[key]=analytics?analytics.counts[key]??'—':'—';
   next.inbox=inbox??'—';
   setCounts(next);
  })();
  return()=>{active=false}},[]);
 const unavailable=Object.values(counts).includes('—');
 return <section>
  <header className={s.pageHeader}><h1>{en?'Dashboard':'داشبورد مدیریت'}</h1><p>{en?'Accounts, content and editorial activity':'حساب‌ها، محتوا و فعالیت تحریریه'}</p></header>
  <div className={s.statsGrid}>{cards.map(([id,fa,label,,Icon,key])=><Link key={id} className={s.statsCard} href={`/${en?'en':'fa'}/admin/${id}`}><Icon aria-hidden/>{en?label:fa}<strong>{counts[key||id]??'…'}</strong></Link>)}</div>
  {Object.keys(counts).length>0&&<div className={s.statsGrid} style={{marginTop:'1rem'}}>{summary.map(([key,fa,label])=><div key={key} className={s.statsCard}><span>{en?label:fa}</span><strong>{counts[key]??'…'}</strong></div>)}</div>}
  {unavailable&&<p role="status">{en?'Some totals are unavailable.':'بعضی آمارها در دسترس نیستند.'}</p>}
 </section>
}
