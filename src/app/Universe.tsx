'use client';
import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type {Region,mountGlobe} from './globe';

export default function Universe({en}:{en:boolean}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const view=useRef<ReturnType<typeof mountGlobe>|null>(null);
  const [regions,setRegions]=useState<Region[]>([]);
  const [country,choose]=useState<Region>();
  const [preview,hover]=useState<Region>();
  const [ready,setReady]=useState(false);
  const lang=en?'en':'fa';
  useEffect(()=>{
    const abort=new AbortController();
    async function start(){
      const response=await fetch('/regions.json',{signal:abort.signal});
      const rows:Region[]=await response.json();
      if(abort.signal.aborted)return;
      const names=new Intl.Collator(lang);
      setRegions(rows.filter(r=>r.iso).sort((a,b)=>names.compare(a.name.split('|')[+en],b.name.split('|')[+en])));
      const {mountGlobe}=await import('./globe');
      if(!canvas.current||abort.signal.aborted)return;
      view.current=mountGlobe(canvas.current,rows,choose,hover);
      setReady(true);
    }
    start().catch(()=>{if(!abort.signal.aborted)setReady(false)});
    return ()=>{abort.abort();view.current?.dispose();view.current=null};
  },[lang,en]);
  useEffect(()=>{if(country&&ready)view.current?.focus(country)},[country,ready]);
  const label=en?'Choose a country':'انتخاب کشور';
  return <div className="figWorld">
    <div className="figSphere">
      <canvas ref={canvas} aria-label={label}/>
      {!ready&&<Image src="/earth.webp" width={460} height={460} alt="" unoptimized/>}
      {preview&&<output>{preview.name.split('|')[+en]}</output>}
      {ready&&<div>{[1.4,0.71,0].map((n,i)=><button key={n} aria-label={(en?['Zoom in','Zoom out','Reset zoom']:['بزرگ‌نمایی','کوچک‌نمایی','بازنشانی بزرگ‌نمایی'])[i]} onClick={()=>view.current?.zoom(n)}>{['+','−','↺'][i]}</button>)}</div>}
    </div>
    <div className="figPick"><select aria-label={label} value={country?.code||''} onChange={e=>choose(regions.find(r=>r.code===e.target.value))}>
      <option value="">{label}</option>{regions.map(r=><option key={r.code} value={r.code}>{r.name.split('|')[+en]}</option>)}
    </select><Link href={`/${lang}/opportunities${country?.iso?'?country='+encodeURIComponent(country.iso.toUpperCase()):''}`}>{en?'Explore':'مشاهده فرصت‌ها'}</Link></div>
    <small>{en?'Illustrative routes · not live data':'مسیرهای روی کره نمایشی‌اند'}</small>
  </div>;
}
