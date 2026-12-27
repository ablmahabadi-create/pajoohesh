"use client";
import {useState} from 'react';
import {Listing,request,useLabels,useTask,type Row} from '@/components/admin/Editorial';
import s from '../admin.module.css';
export default function Imports(){
 const t=useLabels(),{run,busy,feedback}=useTask();
 const [format,setFormat]=useState('json'),[content,setContent]=useState(''),[ready,setReady]=useState(false),[result,setResult]=useState(''),[batch,setBatch]=useState<Row>(),[refresh,setRefresh]=useState(0);
 function reset(){setReady(false);setResult('')}
 function submit(preview:boolean){if(!preview&&(!ready||!confirm(t('داده‌ها ثبت شوند؟','Apply import?'))))return;
 void run(async()=>{reset();const data=await request<{ok:boolean}>('import/opportunities/','POST',{format,content,preview});setReady(preview&&data.ok);setResult(JSON.stringify(data,null,2));setRefresh(n=>n+1);setBatch(undefined)})}
 return <><h1>{t('ورود گروهی فرصت‌ها','Import opportunities')}</h1>{feedback}<fieldset disabled={busy} className={s.adminCard}>
 <label className={s.label}>{t('قالب','Format')}<select className={s.input} value={format} onChange={e=>{reset();setFormat(e.target.value)}}><option value="json">JSON</option><option value="csv">CSV</option></select></label>
 <label className={s.label}>{t('متن داده‌ها','Paste data')}<textarea className={s.input} rows={8} dir="ltr" value={content} onChange={e=>{reset();setContent(e.target.value)}}/></label><div className={s.listToolbar}><button className={s.btn} disabled={!content.trim()} onClick={()=>submit(true)}>{t('پیش‌نمایش','Preview')}</button><button className={`${s.btn} ${s.btnPrimary}`} disabled={!ready} onClick={()=>submit(false)}>{t('ثبت داده‌ها','Apply')}</button></div>
 {result&&<pre dir="ltr" style={{overflow:'auto'}}>{result}</pre>}</fieldset>
 <h2>{t('آخرین دسته‌ها','Recent batches')}</h2>{batch&&<section className={s.adminCard}><pre dir="ltr" style={{overflow:'auto'}}>{JSON.stringify(batch,null,2)}</pre>{batch.status==='applied'&&<button disabled={busy} className={`${s.btn} ${s.btnDanger}`} onClick={()=>{if(confirm(t('این دسته بازگردانی شود؟','Roll back this batch?')))void run(async()=>{const response=await request(`import/batches/${batch.id}/rollback/`,'POST');setResult(JSON.stringify(response,null,2));setBatch(undefined);setReady(false);setRefresh(n=>n+1)})}}>{t('بازگردانی','Roll back')}</button>}</section>}<Listing path="import/batches/" refresh={refresh} open={setBatch} disabled={busy}/></>
}
