type Passenger={person:string;age:number}
type Trip={number:string;date:string;from:string;to:string;cls:string}
type Reservation=Passenger & {id:number;seat:number|null;status:string;details:Trip;voided:number;amount:number}
type Responses={
 state:{user:{name:string;admin:boolean};trips:Reservation[];people:(Passenger & {id:number})[]}
 inventory:{used:number[];n:number;queue:number}
 reserve:{id:number}
 admin:{rows:Reservation[]}
 track:Record<string,unknown>
 detail:Record<string,unknown>
 between:Record<string,unknown>
 pnr:Record<string,unknown>
 seats:Record<string,unknown>
 fare:Record<string,unknown>
 names:unknown[]
 station:unknown[]
} & Record<'login'|'logout'|'register'|'cancel'|'remove'|'profile',Record<string,never>>
export async function api<K extends keyof Responses>(action:K,data:object={}):Promise<Responses[K]> {
 const res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Rail':'1'},body:JSON.stringify(data)})
 const result=await res.json()
 if(!res.ok)throw Object.assign(new Error(result.error||'Unable to process request.'),{status:res.status})
 return result
}
export function sampleJourney(){
 const date=new Date(Date.now()+86400000).toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})
 const from={code:'JP',name:'Jaipur',departure:'09:30',day:1},to={code:'NDLS',name:'New Delhi',arrival:'14:10',day:1}
 const train={name:'Aravalli • Sample train',number:'00001',availableClasses:['SL','3A','2A','1A'],duration:280,coachPosition:'ENG-SLR-GS-S1-S2-S3-B1-B2-B3-A1-H1-SLR',source:from,destination:to}
 const detail={train,route:[{station:from,departure:'09:30'},{station:to,arrival:'14:10'}]}
 return {sample:true,title:'Jaipur → New Delhi',q:{from:'JP',to:'NDLS',date},rows:[{train,from,to,detail,duration:280,sample:true}]}
}
