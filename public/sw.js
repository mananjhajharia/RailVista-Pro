// Navigation only. Never cache accounts, ticket data, or API requests.
self.addEventListener('fetch', event => {
 const r = event.request;
 if (r.mode !== 'navigate' || r.method !== 'GET' || new URL(r.url).pathname !== '/') return;
 event.respondWith(fetch(r).catch(() => new Response(`<!doctype html>
 <meta name="viewport" content="width=device-width,initial-scale=1"><title>RailVista</title>
 <style>body{background:#103c37;color:white;font:17px system-ui;display:grid;place-items:center;min-height:90vh;text-align:center;margin:20px}button{background:#ffdaaa;color:#143632;font:bold 16px system-ui;border:none;padding:14px 30px;border-radius:14px}</style>
 <main><h1>RailVista</h1><p>Connect to the internet to check trains and bookings.</p><button onclick="location.reload()">Try again</button></main>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
