import os,sqlite3,secrets,hashlib,time,re,io,json
from datetime import datetime,timedelta,timezone
from contextlib import contextmanager
from urllib.parse import urlencode
import httpx
from fastapi import FastAPI,Request,Response,HTTPException
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel,Field,ValidationError
from reportlab.pdfgen.canvas import Canvas
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF

app=FastAPI(title="RailVista journeys")
pg=os.getenv("DATABASE_URL")
proxy_secret=os.getenv("PROXY_SECRET","")
if os.getenv("VERCEL") and (not pg or len(proxy_secret)<32):
    raise RuntimeError("Configure DATABASE_URL and PROXY_SECRET")
@app.middleware("http")
async def authorize(request,call_next):
    if proxy_secret and not secrets.compare_digest(request.headers.get("x-proxy-key","").encode(),proxy_secret.encode()):
        return JSONResponse({"error":"Use the RailVista website."},status_code=403)
    return await call_next(request)
if pg:
    if pg.startswith("postgresql://"): pg=pg.replace("postgresql://","postgresql+psycopg://",1)
    from sqlalchemy import create_engine
    engine=create_engine(pg,pool_pre_ping=True,pool_size=1,max_overflow=2,connect_args={"prepare_threshold":None})
@contextmanager
def database(write=False):
    db=engine.raw_connection() if pg else sqlite3.connect(os.getenv("RV_DB","rail.db"),timeout=10)
    try:
        def sql(query,*args):
            c=db.cursor()
            c.execute(query.replace('?','%s') if pg else query,args)
            return [dict(zip([f[0] for f in c.description],r)) for r in c.fetchall()] if c.description else []
        if write:
            if pg: sql('SELECT pg_advisory_xact_lock(976441)')
            else: sql('BEGIN IMMEDIATE')
        yield sql
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally: db.close()

with database(True) as sql:
    pk='SERIAL PRIMARY KEY' if pg else 'INTEGER PRIMARY KEY AUTOINCREMENT'
    sql('CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt TEXT,digest TEXT)')
    sql('CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,name TEXT,expires BIGINT)')
    sql(f'CREATE TABLE IF NOT EXISTS people(id {pk},owner TEXT,person TEXT,age INT)')
    sql(f'CREATE TABLE IF NOT EXISTS trips(id {pk},owner TEXT,person TEXT,age INT,trip TEXT,details TEXT,seat INT,amount INT,voided INT DEFAULT 0,ref TEXT UNIQUE)')
    sql('CREATE UNIQUE INDEX IF NOT EXISTS berth ON trips(trip,seat) WHERE voided=0 AND seat IS NOT NULL')

class Credentials(BaseModel):
    name:str=Field(pattern=r'^[A-Za-z0-9_]{3,24}$')
    password:str=Field(min_length=8,max_length=128)
class Passenger(BaseModel):
    person:str=Field(min_length=1,max_length=65)
    age:int=Field(ge=1,le=120)
class Journey(BaseModel):
    number:str=Field(pattern=r'^[0-9]{5}$')
    source:str=Field(alias='from',pattern=r'^[A-Z0-9-]{1,10}$')
    to:str=Field(pattern=r'^[A-Z0-9-]{1,10}$')
    date:str=Field(pattern=r'^\d{4}-\d\d-\d\d$')
    cls:str
class Booking(Passenger,Journey):
    seat:int|None
    amount:int=Field(ge=0,le=100000)
    ref:str=Field(min_length=8,max_length=64)
    title:str=Field(max_length=180)
    start:str
    end:str
    payment:str
CAP={'SL':24,'3A':24,'2A':18,'1A':12}
IST=timezone(timedelta(hours=5,minutes=30))
def check(ok,message='Check your details.',status=400):
    if not ok: raise HTTPException(status,message)
@app.exception_handler(HTTPException)
async def error(req,e): return JSONResponse({'error':e.detail},status_code=e.status_code)
@app.exception_handler(ValueError)
async def invalid(req,e): return JSONResponse({'error':'Check the information entered.'},status_code=400)
def owner(sql,req):
    rows=sql('SELECT name FROM sessions WHERE token=? AND expires>?',req.cookies.get('rv',''),int(time.time()))
    check(rows,'Sign in required',403)
    return rows[0]['name']
def trips(sql,name):
    rows=sql('SELECT * FROM trips WHERE owner=? ORDER BY id DESC',name)
    for b in rows:
        b['details']=json.loads(b['details'])
        if b['voided']: b['status']='Cancelled'
        elif b['seat']: b['status']='Confirmed'
        else:
            n=sql('SELECT count(*) AS n FROM trips WHERE trip=? AND voided=0 AND seat IS NULL AND id<=?',b['trip'],b['id'])[0]['n']
            b['status']=f'RAC {n}' if n<=2 else f'WL {n-2}'
    return rows

@app.post('/api/{action}')
def handle(action:str,d:dict,request:Request,response:Response):
    check(request.headers.get('X-Rail')=='1' and len(json.dumps(d))<6000)
    response.headers['Cache-Control']='no-store'
    with database(action in ('reserve','cancel','register','login','profile','remove','logout')) as sql:
        if action in ('login','register'):
            u=Credentials(**d)
            name=u.name.lower()
            rows=sql('SELECT * FROM users WHERE name=?',name)
            salt=rows[0]['salt'] if rows else secrets.token_hex(16)
            digest=hashlib.pbkdf2_hmac('sha256',u.password.encode(),bytes.fromhex(salt),600000).hex()
            if action=='register':
                check(not rows,'Username already taken.')
                sql('INSERT INTO users VALUES(?,?,?)',name,salt,digest)
            else: check(rows and secrets.compare_digest(rows[0]['digest'],digest),'Incorrect username or password.',401)
            token=secrets.token_urlsafe(32)
            sql('DELETE FROM sessions WHERE expires<=? OR token=?',int(time.time()),request.cookies.get('rv',''))
            sql('INSERT INTO sessions VALUES(?,?,?)',token,name,int(time.time())+28800)
            response.set_cookie('rv',token,max_age=28800,httponly=True,samesite='lax',secure=bool(proxy_secret) or request.url.scheme=='https' or os.getenv('HTTPS_ONLY')=='1')
            return {}
        name=owner(sql,request)
        if action=='logout':
            sql('DELETE FROM sessions WHERE token=?',request.cookies['rv'])
            response.delete_cookie('rv')
            return {}
        admin=name==os.getenv('RV_ADMIN','')
        if action=='admin':
            check(admin,'Access denied.',403)
            return dict(rows=sql('SELECT id,owner,trip,amount,voided FROM trips ORDER BY id DESC LIMIT 200'))
        if action=='state':
            return dict(user=dict(name=name,admin=admin),people=sql('SELECT * FROM people WHERE owner=?',name),trips=trips(sql,name),legacy=[])
        if action=='profile':
            p=Passenger(**d)
            check(p.person.strip())
            sql('INSERT INTO people(owner,person,age) VALUES(?,?,?)',name,p.person.strip(),p.age)
            return {}
        if action=='remove':
            sql('DELETE FROM people WHERE owner=? AND id=?',name,d.get('id'))
            return {}
        if action=='cancel':
            rows=sql('UPDATE trips SET voided=1 WHERE owner=? AND id=? AND voided=0 RETURNING trip,seat',name,d.get('id'))
            check(rows,'Booking no longer active.')
            b=rows[0]
            if b['seat']:
                sql('UPDATE trips SET seat=? WHERE id=(SELECT min(id) FROM trips WHERE trip=? AND seat IS NULL AND voided=0)',b['seat'],b['trip'])
            return {}
        if action in ('inventory','reserve'):
            j=Journey(**d)
            check(j.source!=j.to and j.cls in CAP and datetime.strptime(j.date,'%Y-%m-%d').date()>=datetime.now(IST).date())
            key=':'.join([j.number,j.date,j.source,j.to,j.cls])
            n=CAP[j.cls]
            rows=sql('SELECT seat FROM trips WHERE trip=? AND voided=0',key)
            used=[r['seat'] for r in rows if r['seat']]
            if action=='inventory':return dict(n=n,used=used,queue=max(0,len(rows)-n))
            b=Booking(**d)
            check(b.person.strip() and b.payment=='approved','Test payment declined.')
            check(datetime.strptime(b.date+' '+b.start,'%Y-%m-%d %H:%M').replace(tzinfo=IST)>datetime.now(IST),'Choose a future departure.')
            check((b.seat is None if len(used)==n else b.seat and 1<=b.seat<=n and b.seat not in used),'Availability changed. Refresh the seat map.',409)
            check(not sql('SELECT id FROM trips WHERE ref=?',b.ref),'Already submitted.',409)
            details=j.model_dump(by_alias=True)|dict(title=b.title,start=b.start,end=b.end)
            return sql('INSERT INTO trips(owner,person,age,trip,details,seat,amount,ref) VALUES(?,?,?,?,?,?,?,?) RETURNING id',name,b.person,b.age,key,json.dumps(details),b.seat,b.amount,b.ref)[0]
    return railway(action,d)

def railway(action,d):
    number=str(d.get('number',''))
    date=d.get('date')
    if date: datetime.strptime(str(date),'%Y-%m-%d')
    params={}
    if action in ('station','names'):
        q=str(d.get('q','')).strip()
        check(2<=len(q)<=60)
        path='lookup/search/'+('stations' if action=='station' else 'trains')
        params=dict(q=q,limit=12 if action=='station' else 20)
    elif action=='pnr':
        check(re.fullmatch('[0-9]{10}',str(d.get('pnr',''))))
        path='pnr/'+str(d['pnr'])
    else:
        if action!='between':check(re.fullmatch('[0-9]{5}',number))
        path='trains/'+number
        if action=='track':
            path+='/live'
            if date:params['date']=date
        elif action=='detail':params['haltsOnly']='true'
        elif action in ('between','fare','seats'):
            j=Journey(**({'number':'00000','cls':'SL'}|d))
            check(j.source!=j.to and re.fullmatch('[A-Z0-9]{2}',j.cls))
            if action=='between':
                path=f'trains/between/{j.source}/{j.to}'
                params=dict(date=j.date)
            else:
                path+='/'+action
                params=dict(source=j.source,destination=j.to,journeyDate=j.date,classCode=j.cls,quotaCode='GN')
        else:raise HTTPException(404,'Unknown request')
    key=os.getenv('RAILRADAR_API_KEY')
    check(key,'Live enquiries need a RailRadar key. Try the sample journey in Find trains.',503)
    try:
        r=httpx.get('https://api.railradar.in/v1/'+path,params=params,headers={'Authorization':'Bearer '+key},timeout=13)
        check(r.is_success,{403:'Lookup unavailable on your API plan.',429:'API quota reached.'}.get(r.status_code,'RailRadar enquiry unavailable.'),502)
        result=r.json()
        check(result.get('data') is not None and result.get('success',True),'No railway data.',502)
        return result['data']
    except httpx.HTTPError:raise HTTPException(502,'RailRadar unavailable.')

@app.get('/tickets/{ticket}.pdf')
def pdf(ticket:int,request:Request):
    with database() as sql:
        name=owner(sql,request)
        b=next((x for x in trips(sql,name) if x['id']==ticket),None)
        check(b,'Record unavailable.',404)
    d=b['details']
    ref='RV'+str(1000+ticket)
    out=io.BytesIO()
    c=Canvas(out,pagesize=(420,460))
    c.setFillColorRGB(.04,.23,.23)
    c.rect(0,355,420,105,fill=1,stroke=0)
    c.setFillColorRGB(1,.91,.73)
    c.setFont('Helvetica-Bold',18)
    c.drawString(24,420,'RailVista   /   '+ref)
    c.drawString(24,380,d['from']+'   to   '+d['to'])
    c.setFillColorRGB(.04,.23,.23)
    c.setFont('Helvetica',12)
    for i,s in enumerate([d['number']+'   '+d['title'][:40],d['date']+'    '+d['start']+' - '+d['end']+' IST',b['person'][:42]+'   /   '+str(b['age']),d['cls']+'   '+b['status']+('   Berth '+str(b['seat']) if b['seat'] and not b['voided'] else ''),'Test payment   INR '+str(b['amount'])]):
        c.drawString(24,319-27*i,s)
    url=(request.headers['x-public-origin']+'/' if proxy_secret else str(request.base_url))+'?rv='+ref
    try:
        import qrcode
        from reportlab.lib.utils import ImageReader
        c.drawImage(ImageReader(qrcode.make(url).get_image()),23,60,104,104)
    except ImportError:
        draw=Drawing(105,105)
        draw.add(QrCodeWidget(url,barWidth=104,barHeight=104))
        renderPDF.draw(draw,c,23,60)
    c.drawString(145,110,'Scan and sign in to view this record')
    c.setFont('Helvetica-Bold',12)
    c.drawString(24,30,'PRACTICE ONLY   /   NOT VALID FOR TRAVEL')
    c.save()
    return Response(out.getvalue(),media_type='application/pdf',headers={'Content-Disposition':f'attachment; filename="{ref}.pdf"','Cache-Control':'no-store'})
if os.path.isdir('dist'):app.mount('/',StaticFiles(directory='dist',html=True))
