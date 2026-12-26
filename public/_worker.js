export default {
 async fetch(req, env) {
  const u = new URL(req.url)
  const pdf = /^\/tickets\/\d+\.pdf$/.test(u.pathname)
  if (!pdf && !u.pathname.startsWith('/api/')) return env.ASSETS.fetch(req)
  const fail = (status,error)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}})
  if (pdf ? req.method!=='GET' : (!/^\/api\/[a-z]+$/.test(u.pathname) || req.method!=='POST'||req.headers.get('X-Rail')!=='1'||req.headers.get('Origin')!==u.origin)) return fail(403,'Invalid request.')
  if(!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(env.API_ORIGIN)||!env.PROXY_SECRET) return fail(503,'Backend setup incomplete.')
  const headers = new Headers({'X-Proxy-Key':env.PROXY_SECRET,'X-Public-Origin':u.origin,'X-Rail':'1','Content-Type':'application/json'})
  const session=req.headers.get('cookie')?.match(/(?:^|;\s*)rv=([\w-]+)/)
  if(session) headers.set('Cookie','rv='+session[1])
  try {
   const r = await fetch(env.API_ORIGIN+u.pathname,{method:req.method,headers,body:pdf?undefined:req.body,redirect:'manual'})
   if(r.status>=300 && r.status<400 || !/application\/(json|pdf)/.test(r.headers.get('content-type')||'')) return fail(502,'Check the Vercel production URL and access settings.')
   const out=new Response(r.body,r)
   out.headers.set('Cache-Control','private, no-store')
   return out
  } catch {return fail(502,'Could not reach the server. Please retry.')}
 }
}
