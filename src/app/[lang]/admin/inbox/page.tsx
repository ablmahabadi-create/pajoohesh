"use client";
import {useState} from 'react';
import {Listing,request,useLabels,useTask,title,type Row} from '@/components/admin/Editorial';
import s from '../admin.module.css';
export default function Inbox(){
 const t=useLabels(),{run,busy,feedback}=useTask();
 const [resource,setResource]=useState('submissions'),[selected,setSelected]=useState<Row>(),[reason,setReason]=useState('');
 function decide(approved:boolean){if(!selected||!confirm(t('تصمیم ثبت شود؟','Record decision?')))return;
 const correction=resource==='corrections',action=correction?'resolve':approved?'approve':'reject';
 void run(async()=>{await request(`${resource}/${selected.id}/${action}/`,'POST',correction?{status:approved?'approved':'rejected',resolution:reason,resolution_reason:reason}:{reason});setSelected(undefined)})}
 return <><h1>{t('پیشنهادها و اصلاحات','Inbox')}</h1>{feedback}{!selected?<><select aria-label={t('نوع درخواست','Request type')} disabled={busy} value={resource} className={s.input} onChange={e=>setResource(e.target.value)}><option value="submissions">{t('پیشنهاد فرصت','Opportunity suggestions')}</option><option value="record-suggestions">{t('پیشنهاد رکورد','Record suggestions')}</option><option value="corrections">{t('اصلاحات','Corrections')}</option></select><Listing key={resource} disabled={busy} path={resource+'/'} open={row=>{setSelected(row);setReason('')}}/></>:<fieldset className={s.adminCard} disabled={busy}><button className={s.btn} onClick={()=>setSelected(undefined)}>{t('بازگشت','Back')}</button><h2>{title(selected)}</h2><dl className={s.profileList}>{Object.entries(selected).map(([key,v])=><div key={key}><dt>{key}</dt><dd dir="auto" style={{overflowWrap:'anywhere'}}>{typeof v==='string'?v:JSON.stringify(v)}</dd></div>)}</dl>
 {!['approved','rejected','published'].includes(selected.status??'')&&<><label className={s.label}>{t('دلیل رد یا نتیجهٔ اصلاح','Rejection reason or correction outcome')}<textarea className={s.input} value={reason} onChange={e=>setReason(e.target.value)}/></label><div className={s.listToolbar}><button className={`${s.btn} ${s.btnPrimary}`} onClick={()=>decide(true)}>{t('تأیید','Approve')}</button><button disabled={!reason.trim()} className={`${s.btn} ${s.btnDanger}`} onClick={()=>decide(false)}>{t('رد','Reject')}</button></div></>}</fieldset>}</>
}
