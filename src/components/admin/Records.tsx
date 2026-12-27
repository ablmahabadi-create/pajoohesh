"use client";
import {useState} from 'react';
import {Listing,request,title,useLabels,useTask,type Row} from './Editorial';
import {useAdminAccess} from './AdminAccessContext';
import s from '@/app/[lang]/admin/admin.module.css';

type Field={name:string;label:string;kind:string;nullable:boolean;required:boolean;choices?:[string|number|boolean,string][]};
const display=(v:unknown)=>v==null?'':typeof v==='object'?JSON.stringify(v,null,2):String(v);
export default function Records({queue=false}:{queue?:boolean}){
 const t=useLabels(),{caps}=useAdminAccess(),[filter,setFilter]=useState('all');
 const core=caps.isAdmin||caps.canEdit;
 const choices=queue
  ?[{value:'opportunities',fa:'فرصت‌ها',en:'Opportunities'},{value:'conferences',fa:'همایش‌ها',en:'Conferences'}]
  :[
    ...(core?[{value:'opportunities',fa:'فرصت‌ها',en:'Opportunities'},{value:'conferences',fa:'همایش‌ها',en:'Conferences'}]:[]),
    ...((caps.isAdmin||caps.canManageSources)?[{value:'sources',fa:'منابع',en:'Sources'}]:[]),
    ...(core?[{value:'conference-indexings',fa:'نمایه‌های همایش',en:'Conference indexing'}]:[]),
  ];
 const [resource,setResource]=useState(choices[0]?.value??'opportunities');
 return <><header className={s.pageHeader}><h1>{queue?t('صف تحریریه','Review queue'):t('مدیریت محتوا','Content')}</h1></header>
 <div className={s.listToolbar}><select className={s.input} aria-label={t('بخش','Resource')} value={resource} onChange={e=>setResource(e.target.value)}>{choices.map(choice=><option key={choice.value} value={choice.value}>{t(choice.fa,choice.en)}</option>)}</select>
 {queue&&<select className={s.input} aria-label={t('صف','Queue')} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{t('همه','All')}</option><option value="reviews">{t('پیش‌نویس‌ها','Drafts')}</option><option value="revisions">{t('نسخه‌ها','Revisions')}</option></select>}</div>
 <Editor key={resource+filter} resource={resource} filter={queue?filter:''}/></>
}
function Editor({resource,filter}:{resource:string;filter:string}){
 const t=useLabels(),{caps}=useAdminAccess(),{run,busy,feedback}=useTask();
 const [fields,setFields]=useState<Field[]>([]),[item,setItem]=useState<Row>(),[versions,setVersions]=useState<Row[]>([]),[notes,setNotes]=useState(''),[refresh,setRefresh]=useState(0);
 const base=resource+'/',workflow=['opportunities','conferences'].includes(resource),path=base+(item?item.id+'/':''),live=item?.publication_status==='published';
 function open(row?:Row){return run(async()=>{
 const url=base+row?.id+'/';
 const [schema,data,revs]=await Promise.all([request<Field[]>(base+'form-fields/'),row?request<Row>(url+'edit-data/'):undefined,row&&workflow?request<Row[]>(url+'revisions/'):[]]);
 setFields(schema);setItem(data);setVersions(revs);setNotes('');
 },'')}
 function close(){setFields([]);setItem(undefined);setRefresh(n=>n+1)}
 function action(label:string,route:string,body?:unknown,remove=false){return <button type="button" className={remove?s.btnDanger:s.btn} onClick={()=>{if(confirm(label+'؟'))void run(async()=>{await request(path+route,remove?'DELETE':'POST',body,item?.version);close()})}}>{label}</button>}
 return <>{feedback}{!fields.length?<>{!filter&&<button className={s.btnPrimary} disabled={busy} onClick={()=>open()}>{t('افزودن','Add')}</button>}<Listing disabled={busy} open={open} refresh={refresh} path={base+(filter?'?queue='+filter:'')}/></>:<fieldset className={s.adminCard} disabled={busy} style={{minWidth:0}}><div className={s.pageHeader}><h2>{item?title(item):t('افزودن','Add')}</h2><button className={s.btn} onClick={close}>{t('بازگشت به فهرست','Back to list')}</button></div>
 {item&&workflow&&<p>{item.publication_status} · {item.review_status} · v{item.version}</p>}
 <form onSubmit={e=>{e.preventDefault();const values=new FormData(e.currentTarget);void run(async()=>{
 const payload:Record<string,unknown>={};
 for(const f of fields){const v=String(values.get(f.name)??'');if(v===display(item?.[f.name]))continue;
 if(!v&&f.nullable)payload[f.name]=null;
 else if(f.kind==='json'){try{payload[f.name]=JSON.parse(v)}catch{throw Error(f.name+': '+t('ساختار JSON نامعتبر است','Invalid JSON'))}}
 else payload[f.name]=f.choices?.find(([key])=>String(key)===v)?.[0]??v;
 }
 if(item&&!Object.keys(payload).length)throw Error(t('تغییری ثبت نشده است','No changes'));
 await request(path+(live?'revisions/':''),item&&!live?'PATCH':'POST',live?{payload}:payload,item?.version);close()
 })}}>
 {fields.map(f=>{const props={className:s.input,name:f.name,required:f.required&&!f.nullable,defaultValue:display(item?.[f.name])};return <label className={s.label} key={f.name}>{f.label} · {f.name} {props.required?'*':''}
 {f.choices?<select {...props}><option value="">—</option>{f.choices.map(([k,label])=><option key={String(k)} value={String(k)}>{label}</option>)}</select>:['json','long'].includes(f.kind)?<textarea {...props} rows={4} placeholder={f.kind==='json'?'JSON':''}/>:<input {...props} type={f.kind==='date'?'date':'text'} placeholder={f.kind==='iso'?'ISO 8601':f.kind==='id'?'ID':''}/>}</label>})}
 <button className={s.btnPrimary}>{live?t('ارسال تغییرات برای بررسی','Propose revision'):t('ذخیره','Save')}</button></form>
 {item&&workflow&&<><h3>{t('عملیات روی نسخهٔ ذخیره‌شده','Actions on saved version')}</h3><textarea className={s.input} value={notes} onChange={e=>setNotes(e.target.value)} placeholder={t('یادداشت بازبین','Review notes')}/>
 <div className={s.listToolbar}>{!live&&<>{caps.canReview&&<>{action(t('تأیید','Approve'),'review/',{review_status:'approved',review_notes:notes})}{action(t('نیاز به اصلاح','Request changes'),'review/',{review_status:'needs_revision',review_notes:notes})}{action(t('رد','Reject'),'review/',{review_status:'rejected',review_notes:notes})}</>}{caps.canPublish&&['approved','reviewed'].includes(item.review_status??'')&&action(t('انتشار','Publish'),'publish/')}</>}
 {live&&caps.canPublish&&action(t('بایگانی','Archive'),'archive/')}{caps.canDeleteDraft&&item.publication_status==='draft'&&!versions.length&&action(t('حذف پیش‌نویس','Delete draft'),'draft/',undefined,true)}</div>
 {versions.map(r=>{const url=`revisions/${r.id}/`;return <article key={r.id}><h4>{r.status} · v{String(r.base_version)}</h4><pre dir="ltr" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{display(r.payload)}</pre><p>{display(r.review_notes)}</p>{caps.canReview&&r.status==='draft'&&<>{action(t('تأیید نسخه','Approve revision'),url+'review/',{review_status:'approved',review_notes:notes})}{action(t('رد نسخه','Reject revision'),url+'review/',{review_status:'rejected',review_notes:notes})}</>}{caps.canPublish&&r.status==='approved'&&action(t('انتشار نسخه','Publish revision'),url+'publish/')}</article>})}</>}
 {item&&resource==='sources'&&caps.isAdmin&&item.status==='candidate'&&item.public_visibility===false&&action(t('حذف منبع پیشنهادی','Delete candidate source'),'candidate/',undefined,true)}
 {item&&resource==='conference-indexings'&&<div className={s.listToolbar}>
 {caps.canReview&&item.verification_status!=='independently_verified'&&action(t('تأیید مستقل نمایه','Verify indexing'),'verify/',{verification_status:'independently_verified'})}
 {caps.canEdit&&action(t('حذف نمایه','Delete indexing'),'',undefined,true)}</div>}</fieldset>}</>
}
