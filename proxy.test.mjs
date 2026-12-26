import worker from './public/_worker.js'
import assert from 'node:assert/strict'
const env={API_ORIGIN:'https://example.vercel.app',PROXY_SECRET:'test'}
const run=origin=>worker.fetch(new Request('https://example.pages.dev/api/login',{method:'POST',headers:{origin,'X-Rail':'1',Cookie:'rv=a; other=b'},body:'{}'}),env)
const originalFetch=global.fetch
global.fetch=async (url,opts)=>{
 assert.equal(url,env.API_ORIGIN+'/api/login')
 assert.equal(opts.headers.get('Cookie'),'rv=a')
 assert.equal(opts.headers.get('X-Proxy-Key'),'test')
 return Response.json({},{headers:{'Set-Cookie':'rv=ok; Secure; HttpOnly'}})
}
assert.equal((await run('https://wrong.example')).status,403)
assert.match((await run('https://example.pages.dev')).headers.get('Set-Cookie'),/rv=ok/)
console.log('Proxy passed')
global.fetch=originalFetch
