"use client";
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {adminFetch,checkAdminAccess} from '@/lib/admin-session';
import s from '@/app/[lang]/admin/admin.module.css';

export type Row = Record<string,unknown> & {id:string|number;version?:number;status?:string;publication_status?:string;review_status?:string};
export type Translate=(fa:string,en:string)=>string;
export function useLabels():Translate{const en=usePathname()?.startsWith('/en/');return (fa,enLabel)=>en?enLabel:fa}

function describeError(status:number,data:unknown,t:Translate):string{
 if(status===401)return `${status} — ${t('نشست منقضی شده است؛ دوباره وارد شوید.','Session expired; sign in again.')}`;
 if(status===403)return `${status} — ${t('شما اجازهٔ انجام این کار را ندارید.','You do not have permission to do this.')}`;
 if(status===404)return `${status} — ${t('رکورد پیدا نشد.','Record not found.')}`;
 if(status===409)return `${status} — ${t('نسخه تغییر کرده است؛ تغییرات خود را کپی کنید، سپس دوباره بارگذاری کنید.','Conflict: copy changes before reloading.')}`;
 if(status>=500)return `${status} — ${t('خطای سرور؛ کمی بعد دوباره تلاش کنید.','Server error; try again later.')}`;
 const details=(data as {error?:{details?:unknown;message?:string}})?.error?.details??(data as {error?:{message?:string}})?.error?.message??data;
 return `${status} — ${t('داده‌ها معتبر نیستند:','Invalid data:')}\n${JSON.stringify(details??'',null,2)}`;
}

export async function request<T>(path:string,method='GET',body?:unknown,version?:number):Promise<T>{
 const t:Translate=(fa,en)=>en;
 if(method!=='GET' && !(await checkAdminAccess()).allowed)throw Error(`403 — ${t('دسترسی مدیریت تأیید نشد.','Admin access not verified.')}`);
 const response=await adminFetch('/editorial/'+path,{method,headers:version==null?{}:{'If-Match':`"${version}"`},body:body===undefined?undefined:JSON.stringify(body)});
 const data=response.status===204?null:await response.json().catch(()=>null);
 if(!response.ok)throw Error(describeError(response.status,data,t));
 return data as T;
}
export function useTask(){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const t=useLabels();
 async function run(work:()=>Promise<void>,message=t('انجام شد.','Done.')){if(busy)return;setBusy(true);setError('');setNotice('');try{await work();setNotice(message)}catch(e){setError(String(e))}finally{setBusy(false)}}
 const feedback=<>{busy&&<p role="status">{t('لطفاً صبر کنید…','Please wait…')}</p>}{error&&<div role="alert" className={s.error}>{error}</div>}{notice&&<p className={s.success} role="status">{notice}</p>}</>;
 return {busy,run,feedback};
}
export function title(row:Row){return String(row.original_title||row.title_fa||row.title_en||row.title||row.name||row.index_name||row.tracking_id||row.id)}
export function Listing({path,open,refresh=0,disabled=false}:{path:string;open:(row:Row)=>void;refresh?:number;disabled?:boolean}){
 const t=useLabels();const [page,setPage]=useState(1),[data,setData]=useState<{results:Row[];next?:string;previous?:string}>(),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{let current=true;request<typeof data>(path+(path.includes('?')?'&':'?')+'page='+page).then(d=>{if(current){setData(d);setError('')}}).catch(e=>{if(current)setError(String(e))});return()=>{current=false}},[path,page,refresh,retry]);
 function go(n:number){setData(undefined);setPage(n);setRetry(r=>r+1)}
 if(error)return <div className={s.error} role="alert">{error}<button className={s.btn} onClick={()=>go(1)}>{t('تلاش دوباره','Retry')}</button></div>;
 if(!data)return <p role="status">{t('در حال بارگذاری…','Loading…')}</p>;
 return <div className={s.adminCard}>{!data.results.length?<p>{t('موردی یافت نشد.','No records.')}</p>:<div className={s.tableWrap}><table className={s.table}><thead><tr><th>{t('عنوان یا شناسه','Title or ID')}</th><th>{t('وضعیت','Status')}</th><th>{t('عملیات','Action')}</th></tr></thead><tbody>{data.results.map(row=><tr key={row.id}><td>{title(row)}<small dir="ltr" style={{display:'block'}}>{String(row.created_at||row.id)}</small></td><td>{[row.publication_status,row.review_status,row.status,row.verification_status].filter(Boolean).join(' · ')||'—'}</td><td><button disabled={disabled} className={s.btn} onClick={()=>open(row)}>{t('بررسی','Open')}</button></td></tr>)}</tbody></table></div>}
 {(data.previous||data.next)&&<div className={s.pagination}><button className={s.btn} disabled={!data.previous} onClick={()=>go(page-1)}>{t('قبلی','Previous')}</button>{page}<button className={s.btn} disabled={!data.next} onClick={()=>go(page+1)}>{t('بعدی','Next')}</button></div>}</div>
}
