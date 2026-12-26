import React from "react"
import {motion, useReducedMotion} from 'motion/react'
import panorama from './scene.svg?raw'
import atlas from './atlas.svg?raw'
import signal from './signal.svg?raw'
import './design.css'
import './motion.css'
type View = 'login'|'search'|'tracking'
export function Panorama({view}:{view:View}){
 const reduced=useReducedMotion()
 const [label,title,subtitle]={
 login:['RAILVISTA  /  INDIA','Your next journey starts here.',''],
 search:['JOURNEY PLANNER','Where to next?','Search by station, train name or number.'],
 tracking:['RUNNING STATUS','Follow your train','See reported times and upcoming stops.']
 }[view]
 return <section className={'vista '+view}>
 <div className="scenery" dangerouslySetInnerHTML={{__html:{login:panorama,search:atlas,tracking:signal}[view]}}/>
 <motion.div className="copy" initial={reduced||view!=="login"?false:{y:14,opacity:0}} animate={{y:0,opacity:1}} transition={{duration:.55}}>
 <span className="flex items-center gap-2 uppercase tracking-widest"><i/>{label}</span>
 <h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</motion.div></section>
}
type Route={from:string;to:string;title:string}
const routes:Route[]=[{from:'JP',to:'NDLS',title:'Jaipur to New Delhi'},{from:'BCT',to:'ADI',title:'Mumbai to Ahmedabad'},{from:'SBC',to:'MAS',title:'Bengaluru to Chennai'}]
export function Shortcuts({select,sample}:{select:(a:string,b:string)=>void;sample:()=>void}){
 const reduced=useReducedMotion()
 return <section className="shortcuts"><h2>Popular journeys</h2>
 <div className="grid gap-3 sm:grid-cols-3">{routes.map(({from,to,title})=>
 <motion.button key={from} whileHover={reduced?{}:{y:-4}} whileTap={reduced?{}:{scale:.98}} onClick={()=>select(from,to)}>
 <strong>{from} <span>⟶</span> {to}</strong><small>{title}</small></motion.button>)}</div>
 <button className="sample" onClick={sample}>Try a sample journey →</button></section>
}
