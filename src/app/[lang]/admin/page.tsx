"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, BookOpen, ClipboardList, Inbox, Layers, LayoutDashboard, Plus, RefreshCw, ShieldCheck, UploadCloud, Users, type LucideIcon } from 'lucide-react';
import { useAdminAccess } from '@/components/admin/AdminAccessContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/admin/metronic/ui/tabs';
import { Skeleton } from '@/components/admin/metronic/ui/skeleton';
import { ErrorState } from '@/components/admin/patterns/error-state';
import { adminDate, adminNumber } from '@/components/admin/patterns/i18n';
import { useServerList, type ServerListResult } from '@/components/admin/patterns/server-list';
import { StatusBadge } from '@/components/admin/patterns/status-badge';
import { ApiError, getAnalytics, type Analytics } from '@/lib/admin/admin-api';
import s from './dashboard.module.css';

type Row = {id:string|number; original_title?:string; title?:string;title_fa?:string;title_en?:string; status?:string; publication_status?:string;review_status?:string;created_at?:string;action?:string;actor_username?:string;error_rows?:number};
type Source = ServerListResult<Row>;
function Panel({title, note, children, action}:{title:string;note?:string;children:ReactNode;action?:ReactNode}) {
 return <section className={s.panel}><header><div><h3>{title}</h3>{note && <p>{note}</p>}</div>{action}</header>{children}</section>
}
function SourceState({source,en}:{source:Source;en:boolean}) {
 if(source.state==='denied')return <ErrorState en={en} denied/>;
 if(source.state==='expired'||source.state==='error')return <ErrorState en={en} onRetry={source.retry}/>;
 return <Skeleton className="h-24 w-full" role="status" aria-label={en?'Loading':'در حال دریافت'}/>;
}

function ActivityPanel({source,en,href}:{source:Source;en:boolean;href:string}){
 const [action,setAction]=useState('');
 const t=(fa:string,eng:string)=>en?eng:fa;
 const n=(v:number)=>adminNumber(v,en);
 const rows=source.data?.results??[];
 const options=Array.from(new Set(rows.map(r=>r.action).filter((v):v is string=>!!v)));
 const selected=options.includes(action)?action:'';
 const filtered=rows.filter(r=>!selected||r.action===selected);
 const hours=Array<number>(24).fill(0);
 for(const row of filtered){
 const date=new Date(row.created_at??'');
 if(Number.isFinite(date.getTime()))hours[date.getHours()]++;
 }
 const peak=Math.max(...hours);
 const total=hours.reduce((a,b)=>a+b,0);
 return <Panel title={t('ساعت‌های فعالیت','Activity by hour')} note={t(`بر اساس ${n(total)} رویداد زمان‌دار از ${n(rows.length)} ردیف دریافتی · ساعت محلی مرورگر`,`${n(total)} timestamped events from ${n(rows.length)} loaded rows · browser local time`)} action={<Link href={href}>{t('گزارش کامل','Full log')}</Link>}>
 {!source.data?<SourceState source={source} en={en}/>:!rows.length?<p>{t('رویدادی ثبت نشده است.','No events recorded.')}</p>:<>
 <select aria-label={t('نوع رویداد','Event type')} value={selected} onChange={e=>setAction(e.target.value)}><option value="">{t('همهٔ رویدادها','All events')}</option>{options.map(v=><option key={v}>{v}</option>)}</select>
 {peak>0&&<div className={s.hours} dir="ltr">{hours.map((value,hour)=><div key={hour} title={`${n(hour)}:00 • ${n(value)}`} aria-label={`${n(hour)}:00 • ${n(value)}`} role="img"><span>{value?n(value):''}</span><i style={{height:`${value/peak*68}%`}}/><small>{hour%3===0?n(hour):''}</small></div>)}</div>}
 <div className={s.scroll}>{filtered.map(row=><div key={row.id} className={s.row}><StatusBadge value={row.action} en={en}/><bdi>{row.actor_username||'—'}</bdi><small>{adminDate(row.created_at,en)}</small></div>)}</div></>}
 </Panel>
}

export default function Dashboard(){
 const en=usePathname()?.startsWith('/en/')??false;
const {caps:c}=useAdminAccess();
  const t=(fa:string,eng?:string)=>eng?(en?eng:fa):fa;
  const n=(v:number)=>adminNumber(v,en);
  const href=(path:string)=>`/${en?'en':'fa'}/admin/${path}`;
 const queue=useServerList<Row>({endpoint:'/editorial/opportunities/',params:{queue:'all'},page:1,pageSize:5,enabled:c.canReview});
 const inbox=useServerList<Row>({endpoint:'/editorial/submissions/',params:{},page:1,pageSize:5,enabled:c.canAccessInbox});
 const imports=useServerList<Row>({endpoint:'/editorial/import/batches/',params:{},page:1,pageSize:100,enabled:c.canUseImports});
 const audit=useServerList<Row>({endpoint:'/editorial/audit-logs/',params:{},page:1,pageSize:100,enabled:c.isAdmin});
 const users=useServerList<Row>({endpoint:'/admin/users/',params:{},page:1,pageSize:1,enabled:c.isAdmin});
 const [version,refresh]=useState(0);
 const [snapshot,setSnapshot]=useState<{version:number;en:boolean;data?:Analytics;error?:'denied'|'error';time?:string}>();
 const [ranked,setRanked]=useState(false);
 const [tab,setTab]=useState('overview');
 useEffect(()=>{
 if(!c.isAdmin)return;
 const controller=new AbortController();
 getAnalytics(en,controller.signal).then(data=>{
 if(!controller.signal.aborted)setSnapshot({version,en,data,time:new Date().toISOString()});
 }).catch((err:unknown)=>{
 if(!controller.signal.aborted)setSnapshot({version,en,error:err instanceof ApiError&&err.status===403?'denied':'error'});
 });
 return ()=>controller.abort();
 },[c.isAdmin,en,version]);
 const current=c.isAdmin&&snapshot?.version===version&&snapshot.en===en?snapshot:undefined;
 const data=current?.data;
 const retry=()=>refresh(v=>v+1);
 const refreshAll=()=>{retry();for(const src of [queue,inbox,imports,audit,users])if(src.state!=='idle')src.retry()};
 const pending=c.isAdmin&&!current||[queue,inbox,imports,audit,users].some(src=>src.state==='loading');
 const analyticsState=current?.error?<ErrorState en={en} denied={current.error==='denied'} onRetry={current.error==='error'?retry:undefined}/>:<Skeleton className="h-48 w-full" role="status" aria-label={t('دریافت آمار','Loading analytics')}/>;
const metricCards:[boolean,string,string,LucideIcon,number,string][]=[
  [c.isAdmin,'users',t('کاربران فعال','Active users'),Users,data?.users.active??0,t(`${n(data?.users.total??0)} حساب کل`)],
  [c.isAdmin,'roles',t('نقش‌ها','Roles'),ShieldCheck,data?.roles?.groups??0,t(`${n(data?.roles?.total_assignments??0)} تخصیص فعال`)],
  [c.canReview,'needs-review',t('بررسی نیازمند','Needs review'),AlertTriangle,data?.needs_review?.count??0,t('فرصت‌های پیش از انتشار','Open opportunities')],
  [c.isAdmin,'activity',t('فعالیت','Activity'),Activity,data?.audit.total??0,t('رویداد ثبت‌شده','Audit events')],
];
 const operations=c.canReview||c.canAccessInbox||c.canUseImports;
 const tabs:[boolean,string,string,LucideIcon][]=[
 [true,'overview',t('نمای کلی','Overview'),LayoutDashboard],
 [c.isAdmin&&c.canAccessContent,'content',t('تحلیل محتوا','Content'),BookOpen],
 [operations,'operations',t('تحریریه و ورود داده','Editorial & imports'),Layers],
 [c.isAdmin,'activity',t('فعالیت‌ها','Activity'),Activity]];
 const categories=data?[
 {label:t('فرصت‌ها','Opportunities'),value:data.content.opportunities,color:'#109b87'},
 {label:t('همایش‌ها','Conferences'),value:data.content.conferences,color:'#5085d4'},
 {label:t('نیازهای پژوهشی','Research needs'),value:data.content.research_needs,color:'#9671cb'},
 {label:t('سازمان‌ها','Organizations'),value:data.content.organizations,color:'#de9942'}]:[];
 const total=categories.reduce((sum,r)=>sum+r.value,0);
 const percent=(value:number,base:number)=>base?new Intl.NumberFormat(en?'en':'fa-IR',{style:'percent',maximumFractionDigits:1}).format(value/base):'—';
 const active=data?.users.active??0;
 const accounts=data?.users.total??0;
 const batches=imports.data?.results??[];
 const known=batches.filter(r=>typeof r.error_rows==='number');
 const errors=known.filter(r=>Number(r.error_rows)>0);
 const open=(path:string,label=t('مشاهده همه','View all'))=><Link href={href(path)}>{label}<ArrowUpRight size={15} aria-hidden/></Link>;
const editorialPanels:[Source,string,string][]=[[queue,'queue',t('صف فرصت‌ها','Opportunity queue')],[inbox,'inbox',t('پیشنهادهای فرصت','Suggestions')]];
  const editorial=<div className={s.grid}>{editorialPanels.filter(([src])=>(src===queue?c.canReview:c.canAccessInbox)).map(([src,path,label])=><Panel key={path} title={label} note={t('تا پنج ردیف از صفحهٔ اول','Up to five rows from page one')} action={open(path)}>
  {!src.data?<SourceState source={src} en={en}/>:src.data.results.length?src.data.results.map(row=><div key={row.id} className={s.row}><bdi>{(en?row.title_en:row.title_fa)||row.original_title||row.title||row.title_fa||row.title_en||`#${row.id}`}</bdi><StatusBadge value={row.review_status||row.publication_status||row.status} en={en}/></div>):<p>{t('موردی وجود ندارد.','No entries.')}</p>}
  </Panel>)}</div>;
 const importReport=c.canUseImports&&<Panel title={t('کنترل ورود گروهی','Import quality')} action={open('imports',t('مدیریت ورود','Manage imports'))}>
 {!imports.data?<SourceState source={imports} en={en}/>:!known.length?<p>{t('داده‌ای برای ارزیابی خطا وجود ندارد.','No error counts available.')}</p>:<><strong>{t(`${n(errors.length)} بسته با ردیف خطادار از ${n(known.length)} بستهٔ قابل ارزیابی`,`${n(errors.length)} of ${n(known.length)} measured batches contain errors`)}</strong><p>{t(`نمونه: ${n(batches.length)} بسته از ${n(imports.data.count)} بسته`, `Sample: ${n(batches.length)} of ${n(imports.data.count)} batches`)}</p><div className={s.track}><i style={{width:`${errors.length/known.length*100}%`,background:'var(--destructive)'}}/></div><div className={s.scroll}>{errors.map(row=><div className={s.row} key={row.id}><bdi>#{row.id}</bdi><StatusBadge value={row.status} en={en}/><span>{n(Number(row.error_rows))} {t('ردیف خطادار','error rows')}</span></div>)}</div></>}
 </Panel>;
 return <section className={s.dashboard} dir={en?'ltr':'rtl'}>
 <header className={s.hero}>
 <div><small><i/>{t('گیتیرا  /  مرکز مدیریت پژوهش','GITIRA  /  RESEARCH ADMIN')}</small><h2>{t('پایش پژوهش و تحریریه','Research & editorial monitor')}</h2><p aria-live="polite">{current?.time?t('دریافت آمار: ','Analytics loaded: ')+adminDate(current.time,en):pending?t('در حال دریافت داده‌ها…','Loading data…'):t('دسترسی‌های مدیریتی','Admin shortcuts')}</p></div>
 <nav>{c.isAdmin&&<Link href={href('users/new')}><Plus size={16}/>{t('افزودن کاربر','Add user')}</Link>}{c.canAccessContent&&open('content',t('مدیریت محتوا','Manage content'))}{c.canUseImports&&<Link href={href('imports')}><UploadCloud size={16}/>{t('ورود گروهی','Bulk import')}</Link>}<button type="button" onClick={refreshAll} disabled={pending} aria-label={t('به‌روزرسانی همه','Refresh all')} title={t('به‌روزرسانی همه','Refresh all')}><RefreshCw size={16}/></button></nav>
 </header>
 <div className={s.metrics}>{metricCards.map(([allowed,path,label,Icon,value,note])=>allowed&&<Link key={path} href={href(path)}><span><Icon size={19}/></span><div><small>{label}</small><strong>{n(value)}</strong><small>{note}</small></div><ArrowUpRight size={16}/></Link>)}</div>
 {c.isAdmin&&['error','expired','denied'].includes(users.state)&&<SourceState source={users} en={en}/>}
 <Tabs dir={en?'ltr':'rtl'} value={tabs.some(([ok,id])=>ok&&id===tab)?tab:'overview'} onValueChange={setTab}>
 <TabsList className={s.tabs} aria-label={t('بخش‌های داشبورد','Dashboard sections')}>{tabs.map(([allowed,id,label,Icon])=>allowed&&<TabsTrigger key={id} value={id}><Icon size={16}/>{label}</TabsTrigger>)}</TabsList>
<TabsContent value="overview">
  {c.isAdmin?(data?<>
  <div className={s.split}>
  <Panel title={t('روند ثبت‌نام‌ها','Signup trend')} note={t(`۳۰ روز گذشته (UTC) در برابر ۳۰ روز قبل · ${n(data?.signups?.current)} در بازهٔ جاری`,`Last 30 days (UTC) vs previous 30 · ${n(data?.signups?.current)} in the current window`)} action={open('users?status=true&ordering=-date_joined',t('کاربران فعال','Active users'))}>
  <div className={s.trend} role="img" aria-label={t(`روند ثبت‌نام ۳۰ روز گذشته: ${n(data?.signups?.current)} ثبت‌نام`,`Last 30 days signup trend: ${n(data?.signups?.current)}`)}>
  {data?.signups?.series.map(point=>{const max=Math.max(1,...(data?.signups?.series?.map(item=>item.count)||[]));return <span key={point.date} title={`${point.date}: ${n(point.count)}`} style={{height:`${Math.round((point.count/max||1)*100)}%`}}/>})}
  </div>
  <div className={s.trendMeta}>
  <span><b>{n(data?.signups?.current)}</b>{t('۳۰ روز اخیر','last 30 days')}</span>
  <span><b>{n(data?.signups?.previous)}</b>{t('۳۰ روز قبل','previous 30 days')}</span>
  <span>{data?.signups?.change_percent===null?t('مقایسهٔ ناتمام','Not comparable'):`${n(data?.signups?.change_percent)}%`}</span>
  </div>
  </Panel>
  <Panel title={t('توزیع نقش‌ها','Role distribution')} note={t('تخصیص‌های فعال، نه کاربران یکتا','Active assignments, not unique users')} action={open('roles',t('مدیریت نقش‌ها','Manage roles'))}>
  <div className={s.roleSummary}><strong>{n(data?.roles?.groups)}</strong><span>{t('گروه','groups')}</span><em>{n(data?.roles?.total_assignments)}</em><span>{t('تخصیص','assignments')}</span></div>
  <div className={s.scroll}>
  {data?.roles?.distribution?.length?(data?.roles?.distribution.slice(0,8)||[]).map(row=>{const max=Math.max(1,...(data?.roles?.distribution?.map(item=>item.count)||[]));return <div className={s.roleRow} key={row.name}><bdi>{row.name}</bdi><div className={s.track}><i style={{width:`${Math.round((row.count/max||1)*100)}%`}}/></div><strong>{n(row.count)}</strong></div>}):<p>{t('تخصیص فعالی وجود ندارد.','No active assignments.')}</p>}</div>
  </Panel>
  </div>
  <Panel title={t('بررسی نیازمند','Needs review')} note={t('فرصت‌های پیش‌نویس یا در انتظار بررسی','Draft or pending-review opportunities')} action={open('queue?resource=opportunities&filter=reviews',t('صف فرصت‌ها','Open queue'))}>
  <div className={s.scroll}>
  {data?.needs_review?.items?.length?(data?.needs_review?.items||[]).map(item=><Link className={s.row} href={href('queue?resource=opportunities&filter=reviews')} key={item.id}><StatusBadge value={item.status} en={en}/><bdi>{item.title}</bdi><small>{adminDate(item.updated_at,en)}</small><ArrowUpRight size={15}/></Link>):<p>{t('موردی برای بررسی نیست.','Nothing needs review.')}</p>}</div>
  </Panel>
  <div className={s.grid}>
  <Panel title={t('وضعیت حساب‌ها','Account status')} note={t('بر اساس فعال بودن حساب، نه آخرین ورود','Enabled accounts, not recent logins')} action={open('users',t('کاربران','Users'))}>
  <div className={s.ring} style={{background:`conic-gradient(var(--primary) ${accounts?active/accounts*360:0}deg,var(--muted) 0)`}}><div><strong>{percent(active,accounts)}</strong><small>{t('حساب فعال','Enabled')}</small></div></div>
  <div className={s.legend}><i/>{t('فعال','Active')}<strong>{n(active)}</strong></div><div className={s.legend}><i style={{background:'var(--muted-foreground)'}}/>{t('غیرفعال','Inactive')}<strong>{n(accounts-active)}</strong></div>
  </Panel>
  <Panel title={t('ترکیب پایگاه پژوهش','Research index')} note={t('سهم هر گروه از مجموع چهار دسته','Share across four categories')} action={c.canAccessContent&&<button onClick={()=>setTab('content')}>{t('مقایسه','Compare')}<ArrowUpRight size={15}/></button>}>
  <div className={s.total}>{n(total)} <small>{t('رکورد','records')}</small></div>
  <div className={s.stack} aria-hidden>{categories.map(r=><i key={r.label} style={{flex:r.value,background:r.color}}/>)}</div>
  {categories.map(r=><div key={r.label} className={s.legend}><i style={{background:r.color}}/>{r.label}<strong>{n(r.value)}</strong><small>{percent(r.value,total)}</small></div>)}
  </Panel>
  </div>
  </> : analyticsState) : editorial}
  </TabsContent>
 {c.isAdmin&&c.canAccessContent&&<TabsContent value="content">{data?<Panel title={t('مقایسهٔ تعداد رکوردها','Compare record counts')} note={t('طول هر نوار نسبت به بزرگ‌ترین گروه است.','Bars are scaled to the largest group.')} action={open('content',t('مدیریت محتوا','Manage content'))}>
 <button aria-pressed={ranked} onClick={()=>setRanked(!ranked)}>{ranked?t('ترتیب پیش‌فرض','Restore order'):t('مرتب‌سازی از بیشترین','Rank by count')}</button>
 {(ranked?[...categories].sort((a,b)=>b.value-a.value):categories).map(r=><div key={r.label}><div className={s.legend}>{r.label}<strong>{n(r.value)}</strong></div><div className={s.track}><i style={{width:`${r.value/Math.max(1,...categories.map(x=>x.value))*100}%`,background:r.color}}/></div></div>)}
 </Panel>:analyticsState}</TabsContent>}
 {operations&&<TabsContent value="operations">{editorial}{importReport}</TabsContent>}
 {c.isAdmin&&<TabsContent value="activity"><ActivityPanel source={audit} en={en} href={href('audit')}/></TabsContent>}
 </Tabs></section>
}
