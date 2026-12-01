const headers = {'Cache-Control':'private, no-store','Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff'};
const login = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>CFD Site Access</title><style>body{font:18px system-ui;background:#f4f6f8;color:#182c42}main{max-width:24rem;margin:12vh auto;padding:2rem;background:white;border-top:5px solid #8b2635}input,button{box-sizing:border-box;width:100%;padding:.7rem;margin:.5rem 0;font:inherit}button{background:#183954;color:white;border:0}</style><main><h1>CFD Event Planning</h1><form method=post><label>Shared password<input name=password type=password autocomplete=current-password required></label><button>Open planning site</button></form>';
const enc = new TextEncoder();
async function signature(secret,message){
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(message))),v=>v.toString(16).padStart(2,'0')).join('');
}
function equal(a,b){
 if(a.length!==b.length)return false;
 let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
 return diff===0;
}
export default {async fetch(req,env){
 const url=new URL(req.url),secret=env.SITE_PASSWORD;
 if(!secret)return new Response('Site access unavailable',{status:503,headers});
 if(req.method==='POST'){
  if(req.headers.get('Origin')!==url.origin)return new Response('Invalid origin',{status:403,headers});
  const supplied=new URLSearchParams(await req.text()).get('password')||'';
  if(!equal(await signature(secret,supplied),await signature(secret,secret)))return new Response(login+'<p>Incorrect password. Please try again.</p></main>',{status:401,headers});
  const expiry=String(Date.now()+8*3600000),tag=await signature(secret,'session:'+expiry);
  return new Response(null,{status:303,headers:{...headers,Location:url.pathname+url.search,'Set-Cookie':'__Host-cfd='+expiry+'.'+tag+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800'}});
 }
 const cookie=/(?:^|;\s*)__Host-cfd=(\d{13})\.([a-f0-9]{64})(?:;|$)/.exec(req.headers.get('Cookie')||'');
 if(!cookie||Number(cookie[1])<=Date.now()||!equal(cookie[2],await signature(secret,'session:'+cookie[1])))return new Response(login+'</main>',{headers});
 const path=['/','/index.html','/SkyNet_9.html','/SkyNet_10.html'].includes(url.pathname)?'/SkyNet_final.html':url.pathname;
 if(!Object.hasOwn(assets,path))return new Response('File not found',{status:404,headers});
 const [type,data]=assets[path];
 const stream=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(req.method==='HEAD'?null:stream,{headers:{...headers,'Content-Type':type}});
}};
