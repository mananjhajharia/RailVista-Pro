import {api,sampleJourney} from './client'
import React from 'react'
import {createRoot} from 'react-dom/client'
import qrcode from 'qrcode-generator'
import {Panorama, Shortcuts} from './Planner'
const icon='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="2" width="16" height="17" rx="4"/><path d="M4 11h16M12 2v9M8 15h1m6 0h1M8 19l-3 4m11-4 3 4"/></svg>'
const {useState, useEffect, useRef} = React
const today = () => new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})
const pretty = d => new Date(d+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})

function Theme(){
 const [dark,set]=useState(document.documentElement.dataset.theme==='dark')
 const title=dark?'Light mode':'Dark mode'
 return <button className="theme" type="button" aria-label={title} title={title} onClick={()=>{
 const value=dark?'light':'dark'
 document.documentElement.dataset.theme=value
 set(!dark)
 try{localStorage.setItem('rv-theme',value)}catch{}
 }}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">{dark?<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>:<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>}</svg></button>
}
function Formation({order}){
 const rail=useRef(null),[selected,choose]=useState(0)
 const cars=String(order||'').split(/[-,\s]+/).filter(Boolean)
 if(!cars.length)return <p>Coach order unavailable</p>
 const kind=c=>/^(ENG|LOCO)/.test(c)?'Engine':/^SLR/.test(c)?'Luggage & guard':/^(GEN|GS|UR)/.test(c)?'General':/^S\d/.test(c)?'Sleeper':/^B\d/.test(c)?'AC 3 tier':/^A\d/.test(c)?'AC 2 tier':/^H\d/.test(c)?'First AC':/^C\d/.test(c)?'Chair car':/^PC/.test(c)?'Pantry':'Coach'
 const move=n=>rail.current.scrollBy({left:n*Math.max(110,rail.current.clientWidth-106),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
 const active=cars[selected]?selected:0
 return <section className="formation" aria-label="Train formation">
 <div className="carhead"><b>Coach order</b><button aria-label="Previous coaches" onClick={()=>move(-1)}>←</button><button aria-label="Next coaches" onClick={()=>move(1)}>→</button></div>
 <div className="cars" ref={rail}>{cars.map((c,i)=>{
 const loco=kind(c)==='Engine',paint=loco?'#bc5027':kind(c)==='General'?'#227464':kind(c)==='Sleeper'?'#325f9a':kind(c)==='Luggage & guard'?'#526375':'#704f91'
 return <button style={{animationDelay:Math.min(i,6)*45+"ms"}} key={i} aria-label={c+' · '+kind(c)+' · position '+(i+1)} aria-pressed={i===active} onClick={e=>{choose(i);e.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'})}}>
 <svg viewBox="0 0 124 74" aria-hidden="true">
 <path stroke="#768987" strokeWidth="4" d="M0 66H124M0 51H124"/>
 {[20,32,92,104].map(x=><circle key={x} cx={x} cy="59" r="6" fill="#142a32" stroke="#93a8ad" strokeWidth="2"/>)}
 <rect x="11" y="45" width="102" height="12" rx="4" fill="#223841"/>
 <path fill={paint} d={loco?'M5 49V30L19 13H115Q120 13 120 19V53H5Z':'M4 53V20Q4 12 12 12H112Q120 12 120 20V53Z'}/>
 <path stroke="#bed0d1" strokeWidth="5" strokeLinecap="round" d={loco?'M21 12H115':'M10 13H114'}/>
 <path stroke="#ffcf87" strokeWidth="3" d="M5 47H119"/>
 {loco?<><path fill="#152f3e" d="M11 31L22 18H40V31Z"/><path stroke="#fce4bb" strokeWidth="3" d="M6 40H16M79 23H110M79 28H110M79 33H110"/><path fill="none" stroke="#61757d" strokeWidth="2" d="M55 10L73 3H95L78 10"/></>:<>{[22,39,56,73,90].map(x=><g key={x}><rect x={x} y="19" width="13" height="12" rx="2" fill="#142e3b"/><path stroke="#acd8dd" strokeWidth="6" d={'M'+(x+2)+' 24h9'}/></g>)}{[8,107].map(x=><rect key={x} x={x} y="19" width="9" height="32" rx="2" fill="#d3e8e6"/>)}</>}
 <text x="62" y="44" textAnchor="middle" fontSize="13" fontWeight="800" fill="white">{c}</text></svg></button>
 })}</div>
 <div key={active} className="carinfo" aria-live="polite"><b>{cars[active]} · {kind(cars[active])}</b><span>{active+1} of {cars.length}</span></div>
 </section>
}

function Brand(){
  return <div className="brand"><span className="icon" dangerouslySetInnerHTML={{__html:icon}}/>RailVista</div>
}

function Login({run,busy,error}){
  const [signup,setSignup]=useState(false)
  const action=signup?'Create account':'Sign in'
  return <div className="cover"><Panorama view="login"/>
    <form id="loginPanel" className="box" onSubmit={e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(e.currentTarget))
      run(async()=>{await api(signup?'register':'login',data)})
    }}>
      <div className="line"><Brand/><Theme/></div><h2>{signup?'Create your account':'Welcome back'}</h2><p className="lead">{signup?'Save journeys and practise booking.':'Sign in to plan and track your trips.'}</p>
      <label>Username<input name="name" required pattern="[A-Za-z0-9_]{3,24}" placeholder="3–24 letters, digits or _"/></label>
      <label>Password<input name="password" type="password" required minLength={8} maxLength={128} placeholder="At least 8 characters"/></label>
      <p role="alert" className="error">{error}</p>
      <button className="primary" disabled={busy}>{action}</button>
      <button type="button" onClick={()=>setSignup(!signup)}>{signup?'Sign in':'Create account'}</button>
      <p>Use fictional details for practice bookings.</p>
    </form>
  </div>
}

const classes={SL:'Sleeper','3A':'3AC','2A':'2AC','1A':'1AC'}
const clock=t=>!t?'—':/^\d\d:\d\d/.test(t)?t:new Date(t).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'})
function useTask(){
 const [error,err]=useState(''),[busy,set]=useState(false)
 async function run(fn){if(busy)return;set(true);err('');try{await fn()}catch(e){err(e.message)}finally{set(false)}}
 return [run,busy,error&&<p className="error" role="alert">{error}</p>]
}
function Track({initial}){
 const [number,num]=useState(initial||''),[date,day]=useState(''),[r,result]=useState(null),[extra,show]=useState(''),[notice,note]=useState('')
 const [run,busy,error]=useTask(),marker=useRef(null)
 const [auto,toggle]=useState(false)
 useEffect(()=>{
  if(!auto||!r?.isLive)return
  const id=setInterval(()=>{if(!document.hidden&&!busy)run(async()=>result(await api('track',{number:r.trainNumber,date:r.startDate})))},90000)
  return ()=>clearInterval(id)
 },[auto,r,busy])
 const load=()=>run(async()=>{result(null);show('');note('');result(await api('track',{number,date}))})
 useEffect(()=>{if(initial)load()},[])
 useEffect(()=>{if(marker.current)marker.current.parentNode.scrollTop=Math.max(0,marker.current.offsetTop-160)},[r?.trainNumber,r?.startDate,r?.currentLocation?.stationCode])
 const route=r?.route||[],cur=r?.currentLocation
 const here=route.find(s=>s.sequence!=null&&s.sequence===cur?.sequence)||route.find(s=>s.stationCode===cur?.stationCode)
 const stops=route.filter(s=>s.isHalt!==false||s===here)
 const coaches=r?.train?.coachPosition||here?.coachPosition||route.find(s=>s.coachPosition)?.coachPosition
 function time(s,k){
  const a=s['scheduled'+k],b=s['actual'+k]||s['estimated'+k]||s['expected'+k]
  const late=s['delay'+k]??((Date.parse(b)-Date.parse(a))/60000)
  return <div className="timing">{clock(a)}<b style={{color:late>0?'var(--late,#ab431e)':'var(--good,#08705e)'}}>{b?clock(b):Number.isFinite(late)?(late>0?'+'+late+'m':late===0?'On time':late+'m'):'—'}</b></div>
 }
 return <section className="tracker railpage"><Panorama view="tracking"/>
 <form className="querybox queries" onSubmit={e=>{e.preventDefault();load()}}>
 <label className="grow">Train number<input required inputMode="numeric" pattern="[0-9]{5}" placeholder="Five-digit train number" value={number} onChange={e=>num(e.target.value)}/></label>
 <label>Start date · optional<input type="date" value={date} onChange={e=>day(e.target.value)}/></label>
 <button className="primary" disabled={busy}>{busy?'Checking…':'Check status'}</button></form>{error}
 {!r&&<div className="hint"><span className="icon" dangerouslySetInnerHTML={{__html:icon}}/><div><b>Follow the current run</b><p>Leave the date blank to find the active journey, or select the date the train left its first station.</p></div></div>}
 {r&&<div className="night">
 <div className="nighthead"><small>RAILRADAR · {r.status?.toUpperCase()}</small><h3>{r.trainNumber} · {r.trainName}</h3>{r.train?.source&&<p>{stationName(r.train.source)} → {stationName(r.train.destination)}</p>}<div className="chips">
 <span>{r.startDate||'Current run'}</span>{r.isLive&&<button onClick={()=>toggle(!auto)}>{auto?'Stop refresh':'Auto · 90s'}</button>}<button onClick={()=>show(extra==='coach'?'':'coach')}>Coach</button>
 <button onClick={()=>run(async()=>{await navigator.clipboard.writeText(location.origin+'/?train='+r.trainNumber);note('Tracking link copied')})}>Share</button>
 <button onClick={()=>show(extra==='alarm'?'':'alarm')}>Alarm</button></div>
 {extra==='coach'&&<Formation order={coaches}/>}
 {extra==='alarm'&&<select aria-label="Reminder station" defaultValue="" onChange={e=>{
 const t=Date.parse(e.target.value)-Date.now()-600000
 if(!Number.isFinite(t)||t<=0||t>2147483647)return note('Choose a later arrival.')
 const station=e.target.selectedOptions[0].text
 setTimeout(()=>alert('Arrival reminder · '+station),t);note('Reminder set 10 min before this estimate. Keep this tab open.')
 }}><option value="">Choose arrival for reminder</option>{stops.map((s,i)=><option key={i} value={s.estimatedArrival||s.expectedArrival||s.scheduledArrival||''}>{s.stationName}</option>)}</select>}
 {notice&&<p>{notice}</p>}</div>
 <div className="railrow labels"><span>Arrival</span><span>Station · IST</span><span>Departure</span></div>
 <div className="railscroll">{!stops.length&&<p>Route details unavailable for this run.</p>}{stops.map((s,i)=>
 <div key={i} ref={s===here?marker:null} className={'railrow stop '+(s===here?'current':'')}>
 {time(s,'Arrival')}<div className="stopname"><i>{s===here&&<span dangerouslySetInnerHTML={{__html:icon}}/>}</i>
 <strong>{s.stationName||s.stationCode}</strong><small>{s.stationCode} · Day {s.arrivalDay||s.departureDay||"—"} · {s.distance!=null?s.distance+' km':''} {s.platform&&<> · Platform <em>{s.platform}</em></>}</small></div>{time(s,'Departure')}</div>)}</div>
 <div className="railfoot"><div><b>{cur?.status==='at-station'?'At ':'Last report · '}{cur?.stationName||r.status} {r.delayMinutes!=null&&(' · '+(r.delayMinutes>0?r.delayMinutes+' min late':r.delayMinutes<0?-r.delayMinutes+' min early':'On time'))}</b>
 <small>{r.isLive?'RailRadar estimate':'Last known status'} · {r.lastUpdatedAt?new Date(r.lastUpdatedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'Time unknown'} IST</small>
 <small>Next halt · {r.nextHalt?.stationName||'—'} · Coloured times are reported or estimated</small></div>
 <button aria-label="Refresh status" onClick={()=>{num(r.trainNumber);day(r.startDate||'');run(async()=>result(await api('track',{number:r.trainNumber,date:r.startDate})))}}>↻</button></div>
 </div>}</section>
}
const trainClasses={...classes,'3E':'AC Economy',CC:'AC Chair Car',EC:'Executive','2S':'Second Sitting',FC:'First Class',EA:'Anubhuti',EV:'Vistadome AC',VC:'Vistadome Chair Car',VS:'Vistadome'}
const duration=m=>m==null?'—':Math.floor(m/60)+'h '+Math.round(m%60)+'m'
const units=(x,u)=>x==null?'—':x+' '+u
const runs=a=>!Array.isArray(a)||!a.length?'Days unavailable':a.length===7?'Daily':a.map(v=>String(v).slice(0,3)).join(' · ')
const stationName=s=>s?.name||s?.code||'—'
const cached=new Map()
async function lookup(k,q){
 const key=JSON.stringify([k,q]),entry=cached.get(key)
 if(entry&&Date.now()<entry.until)return entry.data
 const data=await api(k,q)
 if(cached.size>80)cached.delete(cached.keys().next().value)
 cached.set(key,{data,until:Date.now()+(['fare','seats'].includes(k)?60000:300000)})
 return data
}
function Station({label,value,set}){
 const [options,list]=useState(null),[run,busy,error]=useTask()
 function resolve(){const q=value.trim();list(null);run(async()=>{const rows=await lookup('station',{q});list({q,rows})})}
 return <div className="stationField"><label>{label}<span className="fieldrow"><input required placeholder="City or code" maxLength={60} value={value} onChange={e=>{list(null);set(e.target.value.toUpperCase())}} onKeyDown={e=>{if(e.key==='Enter'&&value.trim().length>=2){e.preventDefault();resolve()}}}/></span></label>
 <button className="resolve" aria-label={'Look up '+label} type="button" disabled={busy||value.trim().length<2} onClick={resolve}>{busy?'…':'Find code'}</button>
 {options&&options.q===value.trim()&&<div className="options"><button type="button" onClick={()=>list(null)}>Close ×</button>{!options.rows.length&&<p>No match. Try another station name.</p>}{options.rows.map(s=><button type="button" key={s.code} onClick={()=>{set(s.code);list(null)}}><b>{s.code}</b> {s.name}</button>)}</div>}{error}</div>
}
function Find({book,track}){
 const [from,start]=useState(''),[to,end]=useState(''),[date,day]=useState(today),[cls,choose]=useState('3A'),[r,set]=useState(null)
 const [mode,change]=useState('route'),[term,type]=useState(''),[sort,order]=useState('Departure'),[filter,narrow]=useState('')
 const [run,busy,error]=useTask()
 const items=(r?.rows||[]).filter(x=>[x.train.name,x.train.number,x.train.type].join(' ').toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>sort==='Fastest'?(a.duration??Infinity)-(b.duration??Infinity):sort==='Number'?String(a.train.number).localeCompare(String(b.train.number)):String(a.from?.departure||'').localeCompare(String(b.from?.departure||'')))
 async function search(){
 set(null);narrow('')
 if(mode==='train'){
 const q=term.trim()
 if(/^\d{5}$/.test(q)){
 const detail=await lookup('detail',{number:q})
 set({rows:[{train:detail.train,detail}],title:'Train '+q});return
 }
 const list=await lookup('names',{q})
 set({title:'Results for '+q,rows:list.map(t=>({train:t,from:{name:t.sourceName,code:t.source},to:{name:t.destName||t.destination,code:t.dest}}))});return
 }
 const q={from:from.trim(),to:to.trim(),date}
 if(!/^[A-Z0-9-]{1,10}$/.test(q.from)||!/^[A-Z0-9-]{1,10}$/.test(q.to)||q.from===q.to)throw Error('Choose two different station codes. Use Find code for city names.')
 const data=await lookup('between',q)
 set({title:stationName(data.from)+' → '+stationName(data.to),rows:data.trains||[],q})
 }
 return <section className="railpage"><Panorama view="search"/>
 <form className="querybox" onSubmit={e=>{e.preventDefault();run(search)}}>
 <div className="switches">{[['route','Between stations'],['train','Train name or number']].map(([key,text])=><button type="button" key={key} className={mode===key?'active':''} disabled={busy} onClick={()=>{set(null);change(key);order(key==='train'?'Number':'Departure')}}>{text}</button>)}</div>
 <div className="queries">{mode==='route'?<>
 <Station label="From" value={from} set={start}/><button type="button" className="swap" aria-label="Swap stations" onClick={e=>{if(!matchMedia("(prefers-reduced-motion: reduce)").matches)e.currentTarget.animate([{rotate:"0deg"},{rotate:"180deg"}],{duration:360,easing:"ease-in-out"});start(to);end(from)}}>⇄</button><Station label="To" value={to} set={end}/>
 <label>Journey date<input required type="date" min={today()} value={date} onChange={e=>day(e.target.value)}/></label>
 <label>Class<select value={cls} onChange={e=>choose(e.target.value)}>{Object.entries(trainClasses).map(([c,name])=><option key={c} value={c}>{name}</option>)}</select></label>
 </>:<label className="grow">Service<input required minLength={2} maxLength={60} placeholder="Enter train name or five-digit number" value={term} onChange={e=>type(e.target.value)}/></label>}
 <button className="primary" disabled={busy}>{busy?'Searching…':'Search trains'}</button></div>{error}</form>
 {!r?<Shortcuts select={(a,b)=>{change('route');start(a);end(b)}} sample={()=>{
 const example=sampleJourney()
 change('route');start('JP');end('NDLS');day(example.q.date);choose('3A');narrow('')
 set(example)
 }}/>:<>
 <div className="resultshead"><div><h2>{r.title}</h2><small>{r.q&&pretty(r.q.date)+' · '}{items.length} {r.sample?'sample service · Practice only':'services · RailRadar'} · IST</small></div>
 <input aria-label="Filter results" placeholder="Filter trains…" value={filter} onChange={e=>narrow(e.target.value)}/>{r.q&&<select aria-label="Sort results" value={sort} onChange={e=>order(e.target.value)}><option>Departure</option><option>Fastest</option><option>Number</option></select>}</div>
 {!items.length&&<p>No matching services. Try another station, date or train name.</p>}
 {items.map((x,i)=><Service key={[r.title,r.q?.date,x.train.number,x.from?.departure,cls].join(':')} x={x} plan={(a,b)=>{start(a||'');end(b||'');change('route');set(null);order('Departure');window.scrollTo(0,0)}} query={r.q} cls={cls} book={book} track={track}/>)}</>}
 <p>RailRadar supplies train information. Practice bookings are free and invalid for travel.</p></section>
}
function Service({x,plan,query,cls,book,track}){
 const [detail,set]=useState(x.detail),[panel,view]=useState(x.detail?'route':''),[fare,price]=useState(null),[selected,pick]=useState(cls)
 const [run,busy,error]=useTask()
 const t=detail?.train||x.train,number=String(t.number)
 const a=x.from||t.source,b=x.to||t.destination
 const offered=t.availableClasses?.length?t.availableClasses:t.classes||[]
 const q={...query,number,cls:selected}
 const start=a?.departure?.slice(0,5),end=b?.arrival?.slice(0,5)
 const departed=query&&Date.parse(q.date+'T'+start+':00+05:30')<=Date.now()
 const available=!offered.length||offered.includes(selected)
 const dayDiff=b?.day-a?.day
 async function expand(k){
 if(panel===k){view('');return}
 if(!detail)set(await lookup('detail',{number}))
 view(k)
 }
 async function check(){
 price(null)
 const [s,f]=await Promise.allSettled([lookup('seats',q),lookup('fare',q)])
 price({s:s.value,f:f.value,seatError:s.reason?.message,fareError:f.reason?.message})
 }
 const metrics=detail&&{'Full distance':units(t.distance,'km'),'Total time':duration(t.duration),'Halts':t.totalHalts,'Avg speed':units(t.avgSpeed,'km/h'),'Max speed':units(t.maxSpeed,'km/h'),'Return train':t.returnTrain,'Category':t.category,'Reversals':t.reversalStations?.join(', ')|| (t.hasReversal===false?'None':null)}
 return <article className="result">
 <div className="resulttop"><span className="icon" dangerouslySetInnerHTML={{__html:icon}}/><div><small>#{number} {t.type&&' · '+t.type}</small><h3>{t.name||'Name unavailable'}</h3></div><span className="days">{runs(t.runDays)}</span></div>
 <div className="leg"><div><strong>{query?start||'—':a?.code}</strong><small>{stationName(a)} {query&&a?.code}</small></div>
 <div className="railbar"><b>{duration(query?x.duration:t.duration)}</b><div/><small>{units(query?x.distance:t.distance,'km')} {x.totalHaltsBetween!=null&&' · '+x.totalHaltsBetween+' stops'}</small></div>
 <div><strong>{query?end||'—':b?.code}</strong>{dayDiff>0&&<sup> +{dayDiff}d</sup>}<small>{stationName(b)} {query&&b?.code}</small></div></div>
 <div className="actions"><button disabled={busy} className={panel==='route'?'active':''} onClick={()=>run(()=>expand('route'))}>Train details</button>
 <button disabled={busy} className={panel==='coach'?'active':''} onClick={()=>run(()=>expand('coach'))}>Coaches</button>
 {!x.sample&&<button onClick={()=>track(number)}>Track train ↗</button>}
 {query&&<><select aria-label={'Class for '+number} disabled={busy} value={selected} onChange={e=>{price(null);pick(e.target.value)}}>{Object.entries(trainClasses).map(([c,label])=><option key={c} value={c}>{label}</option>)}</select>
 <button style={x.sample?{display:'none'}:undefined} disabled={busy||!available} className="primary" onClick={()=>run(check)}>{busy?'Loading…':'Seats & fare'}</button></>}</div>
 {error}{!available&&query&&<p>This class is not listed for this train. Choose another class.</p>}
 {detail&&panel&&<section className={"detail "+panel}><h3>{stationName(t.source)} → {stationName(t.destination)}</h3>
 <p>{offered.length?'Classes · '+offered.join(' / '):'Classes unavailable'} · {runs(t.runDays)}</p>
 {panel==='coach'?<Formation order={t.coachPosition}/>:<>
 <div className="stats">{Object.entries(metrics).map(([key,v])=><div key={key}><small>{key}</small><b>{v??'—'}</b></div>)}</div>
 <div className="schedule"><table><thead><tr>{['Station','Day','Arrival','Departure','Platform','Distance'].map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{detail.route?.map((s,i)=><tr key={i} className={[q.from,q.to].includes(s.station?.code)?'active':''}><td>{stationName(s.station)} · {s.station?.code}</td><td>{s.arrivalDay??s.departureDay??'—'}</td><td>{s.arrival||'—'}</td><td>{s.departure||'—'}</td><td>{s.platform??'—'}</td><td>{units(s.distance,'km')}</td></tr>)}</tbody></table>{!detail.route?.length&&<p>No timetable returned.</p>}</div></>}</section>}
 {fare&&<div className="detail prices"><h3>{trainClasses[selected]} · General quota · {pretty(q.date)}</h3>
 <p>{fare.s?.calendar?.find(v=>v.date===q.date)?.status||fare.seatError||'Forecast unavailable for this date'} · {fare.f?.breakdown?.totalFare!=null?'₹'+fare.f.breakdown.totalFare:fare.fareError||'Fare unavailable'}</p>
 <div className="forecast">{fare.s?.calendar?.map(v=><div className={q.date===v.date?'active':''} key={v.date}><small>{pretty(v.date)}</small>{v.status}</div>)}</div>
 {fare.f?.breakdown&&<details><summary>Fare breakdown</summary>{Object.entries(fare.f.breakdown).map(([k,v])=><p key={k}>{k.replace(/[A-Z]/g,c=>' '+c.toLowerCase())} · ₹{v}</p>)}</details>}
 </div>}
 <div className="local bookingOptions">
 <div><b>Practice booking</b><small>{!query?'Choose stations and a date to practise.':departed?'Scheduled departure has passed.':!available?'Select a class offered on this train.':!classes[selected]?'Choose SL, 3A, 2A or 1A where offered.':!start||!end?'Journey times unavailable.':'Try seat selection and test checkout. No valid ticket.'}</small>
 {!query?<button onClick={()=>plan(a?.code,b?.code)}>Choose journey</button>:<button disabled={!!departed||!available||!classes[selected]||!start||!end} onClick={()=>book({...q,title:t.name||number,start,end,amount:x.sample?540:Number(fare?.f?.breakdown?.totalFare)||0})}>Practice booking →</button>}</div>
 </div>
 </article>
}
function Passenger({people=[]}){
 const [person,set]=useState(''),[age,years]=useState('')
 return <>{people.length>0&&<label>Saved passenger<select defaultValue="" onChange={e=>{const p=people.find(x=>x.id===+e.target.value);set(p?.person||'');years(p?.age||'')}}><option value="">New passenger</option>{people.map(p=><option key={p.id} value={p.id}>{p.person} · {p.age}</option>)}</select></label>}
 <label>Passenger name<input value={person} name="person" onChange={e=>set(e.target.value)} required maxLength={65}/></label>
 <label>Age<input value={age} name="age" onChange={e=>years(e.target.value)} required type="number" min="1" max="120"/></label></>
}
function Reserve({q,data,finish}){
 const [map,set]=useState(null),[seat,pick]=useState(null),[run,busy,error]=useTask()
 const refresh=()=>run(async()=>{pick(null);set(await api('inventory',q))})
 useEffect(()=>{refresh()},[])
 const full=map&&map.used.length===map.n
 return <form className="box narrow reserve" onSubmit={e=>{
 e.preventDefault();const fields=Object.fromEntries(new FormData(e.target))
 run(async()=>{
 if(fields.payment!=='approved')throw Error('Test payment declined. No reservation made.')
 const r=await api('reserve',{...q,...fields,age:+fields.age,seat,ref:crypto.randomUUID()})
 await finish(r.id)
 })}}>
 <small>PRACTICE BOOKING · NO REAL PAYMENT · INVALID FOR TRAVEL</small><h2>{q.from} → {q.to} · {classes[q.cls]}</h2>
 <p>{q.number} · {q.title} · {pretty(q.date)} · {q.start}</p>
 <Passenger people={data.people}/><div className="line"><h3>Choose one berth</h3><button type="button" onClick={refresh}>Refresh</button></div>
 <small>Illustrative coach · Local inventory only · Grey seats are taken</small>
 {map&&<div className="berths">{Array.from({length:map.n},(_,i)=><button type="button" key={i} disabled={map.used.includes(i+1)} aria-pressed={seat===i+1} onClick={()=>pick(i+1)}>{i+1}</button>)}</div>}
 {full&&<p>Full · Join {map.queue<2?'RAC '+(map.queue+1):'WL '+(map.queue-1)}. Cancellations promote the queue in order.</p>}
 <h3>Payment sandbox · {q.amount?'₹'+q.amount:'₹0 test checkout'}</h3>
 <small>No money is collected. No travel entitlement. Use fictional passenger details.</small>
 <label>Test outcome<select name="payment"><option value="approved">Approve</option><option value="declined">Decline</option></select></label>
 {error}<button className="primary" disabled={busy||(!seat&&!full)}>{full?'Join queue':'Confirm test booking'}</button></form>
}
function Ticket({b,refresh,track}){
 const [run,busy,error]=useTask(),[confirm,ask]=useState(false)
 const q=b.details
 const ref='RV'+(1000+b.id)
 let qr=''
 if(qrcode){const code=qrcode(0,'M');code.addData(location.origin+'/?rv='+ref);code.make();const canvas=document.createElement('canvas'),size=code.getModuleCount()
 canvas.width=canvas.height=(size+8)*5
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000'
 for(let i=0;i<size;i++)for(let j=0;j<size;j++)if(code.isDark(i,j))ctx.fillRect((j+4)*5,(i+4)*5,5,5)
 qr=canvas.toDataURL()}
 return <article className="box narrow ticket"><Brand/><div className="perforation" aria-hidden="true"/><h2>{q.from} → {q.to}</h2><h3>{ref} · {b.status}</h3>
 <p>{q.number} · {q.title}</p><p>{pretty(q.date)} · {q.start} → {q.end} IST</p>
 <p>{b.person} · {b.age} years · {classes[q.cls]} {b.seat&&!b.voided?'· Berth '+b.seat:''}</p>
 <p>Test transaction · ₹{b.amount} · {b.voided?'Reversed':'Approved'}</p>
 {qr?<img src={qr} alt="Scan to open your RailVista reservation"/>:<p>QR library unavailable. Reload to retry.</p>}
 <h3>RailVista record · Not valid for travel</h3>
 <button className="primary" onClick={()=>run(async()=>{
 if(/[^ -~]/.test(b.person+q.title)){window.print();return}
 window.location.assign('/tickets/'+b.id+'.pdf')
 })}>Download PDF</button><button onClick={()=>window.print()}>Print</button>{q.number!=='00001'&&<button onClick={()=>track(q.number)}>Track train</button>}
 {!b.voided&&<button disabled={busy} onClick={()=>confirm?run(async()=>{await api('cancel',{id:b.id});await refresh()}):ask(true)}>{confirm?'Confirm cancellation':'Cancel ticket'}</button>}
 {confirm&&!b.voided&&<button onClick={()=>ask(false)}>Keep ticket</button>}{error}</article>
}
function Pnr({open,track,data}){
 const [r,set]=useState(null),[run,busy,error]=useTask()
 return <section className="box narrow enquiry" aria-busy={busy}><h2>PNR enquiry</h2><form onSubmit={e=>{
 e.preventDefault();const pnr=e.target.code.value.trim().toUpperCase()
 run(async()=>{
 set(null)
 if(/^RV\d+$/.test(pnr)){open(+pnr.slice(2)-1000);return}
 if(/^\d{10}$/.test(pnr)){set(await api('pnr',{pnr}));return}
 const b=data.legacy.find(x=>x.pnr===+pnr)
 if(!b)throw Error('Use a 10-digit railway PNR or your RV reference.')
 set({old:b})
 })}}>
 <label>Railway PNR or RailVista reference<input name="code" placeholder="10 digits or RV1001" required/></label>
 <p>Only enter your own railway PNR. Ten-digit enquiries go to RailRadar and are not saved by RailVista.</p>
 <button className="primary" disabled={busy}>Check status</button></form>{error}
 {r?.old?<p>#{r.old.pnr} · {r.old.person} · {r.old.cancelled?'Cancelled':'Confirmed'}</p>:r&&<>
 <h3>{r.train?.number} · {r.train?.name}</h3><p>{r.train?.boardingPoint?.name} → {r.train?.reservationUpto?.name}</p>
 <p>{r.journey?.date} · {r.journey?.class} · {r.charting?.status}</p>
 {r.passengers?.map((p,i)=><div className="box" key={i}>Passenger {i+1} · {p.bookingStatus} → <b>{p.currentStatus}</b> {p.coach} {p.berthNumber} {p.berthCode}</div>)}
 {r.train?.number&&<button onClick={()=>track(r.train.number)}>Track train</button>}</>}</section>
}
function App(){
 const params=new URLSearchParams(location.search)
 const [page,go]=useState(params.has('train')?'Track train':params.has('rv')?'Ticket':'Find trains')
 const [item,select]=useState(params.get('train')||Number(params.get('rv')?.slice(2))-1000)
 const [data,set]=useState(null),[run,busy,error]=useTask(),[admin,setAdmin]=useState([])
 const refresh=async()=>set(await api('state'))
 const [slow,showSlow]=useState(false)
 const loginStarted=useRef(false)
 useEffect(()=>{
  const timer=setTimeout(()=>showSlow(true),1800)
  api('state').then(v=>{if(!loginStarted.current)set(v)}).catch(()=>{}).finally(()=>{clearTimeout(timer);showSlow(false)})
  return ()=>clearTimeout(timer)
 },[])
 const visit=(p,i)=>{select(i);go(p);history.replaceState(null,'',location.pathname);window.scrollTo(0,0)}
 const track=n=>visit('Track train',n),open=id=>visit('Ticket',id)
 useEffect(()=>{
 if(!data||!['Ticket','My bookings'].includes(page))return
 const t=setInterval(()=>{if(!document.hidden)refresh().catch(()=>{})},60000)
 return ()=>clearInterval(t)
 },[data?.user.name,page])
 if(!data)return <Login run={fn=>run(async()=>{loginStarted.current=true;await fn();await refresh()})} busy={busy} error={error||(slow&&<small role='status'>Connecting to the reservation server…</small>)}/>
 const b=data.trips.find(t=>t.id===item)
 return <><header><Brand/><Theme/><nav>{['Find trains','Track train','My bookings','PNR status','Passengers',...(data.user.admin?['Admin']:[])].map(p=><button className={p===page?'active':''} key={p} disabled={busy} onClick={()=>run(async()=>{
 if(p==='Admin')setAdmin((await api('admin')).rows)
 if(['My bookings','Passengers'].includes(p))await refresh()
 visit(p)
 })}>{p}</button>)}
 <button onClick={()=>run(async()=>{await api('logout');location.assign('/')})}>Sign out</button></nav></header><main>{error}
 <div hidden={page!=='Find trains'}><Find book={q=>visit('Reserve',q)} track={track}/></div>
 {page==='Track train'&&<Track key={item} initial={item}/>}
 {page==='Reserve'&&<Reserve q={item} data={data} finish={async id=>{await refresh();open(id)}}/>}
 {page==='Ticket'&&(b?<Ticket b={b} refresh={refresh} track={track}/>:<p>Reservation unavailable for this account.</p>)}
 {page==='PNR status'&&<Pnr open={open} track={track} data={data}/>}
 {page==='Passengers'&&<section className="box narrow profiles"><h2>Saved passengers</h2><p>For local bookings only. Use fictional names and ages.</p>
 {data.people.map(p=><div className="line" key={p.id}>{p.person} · {p.age}<button onClick={()=>run(async()=>{await api('remove',{id:p.id});await refresh()})}>Remove</button></div>)}
 <form key={data.people.length} onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));run(async()=>{await api('profile',{...f,age:+f.age});await refresh()})}}><Passenger/><button disabled={busy} className="primary">Save passenger</button></form></section>}
 {page==='My bookings'&&<><h2>My bookings</h2>{!data.trips.length&&!data.legacy.length&&<p>No bookings yet. Choose Find trains to begin.</p>}
 {data.trips.map((r,i)=><article style={{animationDelay:Math.min(i,5)*63+"ms"}} className="box line tripCard" key={r.id}><div><small>RV{1000+r.id} · {r.status}</small><h3>{r.details.from} → {r.details.to}</h3>{r.details.title} · {pretty(r.details.date)} · {classes[r.details.cls]}</div><button className="active" onClick={()=>open(r.id)}>View ticket</button></article>)}
 {data.legacy.map(r=><article className="box line" key={r.pnr}><div>#{r.pnr} · Jaipur → {r.destination} · {r.person} · {r.d} · ₹{r.total} · {r.cancelled?'Cancelled':'Confirmed'}</div>{!r.cancelled&&<button onClick={()=>{if(confirm('Cancel this booking?'))run(async()=>{await api('cancel',{legacy:true,id:r.pnr});await refresh()})}}>Cancel</button>}</article>)}</>}
 {page==='Admin'&&<><h2>Recent reservations</h2>{admin.map(r=><p className="ledger" key={r.id}>RV{1000+r.id} · {r.owner} · {r.trip} · {r.voided?'Cancelled':'Active'} · ₹{r.amount}</p>)}</>}
 </main><footer>RailVista · {data.user.name} · Train information from RailRadar · Local reservations only</footer></>
}
createRoot(document.getElementById('root')).render(<App/>)

if(import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{})
