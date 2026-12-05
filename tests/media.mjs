import assert from 'node:assert/strict';
import worker from '../relay/worker.mjs';
const env={ALLOWED_ORIGINS:'https://owner.github.io',ALLOWED_HOSTS:'api.example.com,cdn.example.com'};
const base='https://relay.example.com', origin='https://owner.github.io';
const calls=[];
globalThis.fetch=async (raw,opts)=>{let u=new URL(raw);calls.push({u,opts});let headers={'Content-Type':'application/octet-stream'};
 if(u.pathname==='/opaque'){return new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('#EXT'));c.enqueue(new TextEncoder().encode('M3U\n#EXTINF:3,\nclip.ts\n#EXT-X-ENDLIST'));c.close()}}),{headers});}
 if(u.pathname==='/picture'){return new Response(Uint8Array.of(255,216,255,224,0,10),{headers:{'Content-Type':'image/jpeg','Cross-Origin-Resource-Policy':'same-origin','Content-Disposition':'attachment; filename="image.jpg"'}})}
 if(u.pathname==='/html')return new Response('<html>not media</html>',{headers:{'Content-Type':'text/html'}});
 if(u.pathname==='/blocked')return new Response('Forbidden',{status:403});
 if(u.pathname==='/range-retry'&&opts.headers.has('range'))return new Response(null,{status:416});
 if(u.pathname==='/missing-host.m3u8')return new Response('#EXTM3U\n#EXTINF:3,\nhttps://not-approved.example.net/seg.ts\n',{headers:{'Content-Type':'application/vnd.apple.mpegurl'}});
 return new Response('media data',{status:opts.headers.has('range')?206:200,headers:{'Content-Type':'video/mp4',...(opts.headers.has('range')?{'Content-Range':'bytes 0-9/100'}:{})}});
};
const req=(path,query='',host='cdn.example.com',headers={})=>worker.fetch(new Request(base+'/media?url='+encodeURIComponent('https://'+host+path)+query,{headers:{Origin:origin,...headers}}),env);
let r=await req('/opaque','&probe=1');assert.equal(r.headers.get('X-Youmu-Probe'),'1');assert.equal((await r.json()).hls,true);assert.equal(calls.at(-1).opts.headers.get('Range'),'bytes=0-4095');
r=await req('/opaque','&hls=1');assert.match(await r.text(),/https:\/\/relay.example.com\/media\?/);
r=await req('/picture');assert.equal(r.headers.get('Content-Type'),'image/jpeg');assert.equal(r.headers.get('Cross-Origin-Resource-Policy'),null);assert.equal(r.headers.get('Content-Disposition'),null);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
r=await req('/html','&probe=1');assert.equal(r.status,502);assert.match(await r.text(),/而非媒体/);
r=await req('/blocked','&probe=1');assert.equal(r.status,403);assert.match(await r.text(),/HTTP 403/);
r=await req('/range-retry','&probe=1');assert.equal(r.status,200);assert.equal((await r.json()).hls,false);assert.equal(calls.at(-1).opts.headers.has('range'),false);
r=await req('/clip.mp4','&probe=1');assert.equal((await r.json()).range,true);
r=await req('/missing-host.m3u8','&hls=1');assert.equal(r.status,502);assert.match(await r.text(),/未授权：not-approved.example.net/);
const n=calls.length;r=await req('/anything','&probe=1','not-approved.example.net');assert.equal(r.status,502);assert.equal(calls.length,n);
r=await worker.fetch(new Request(base+'/health',{headers:{Origin:origin}}),env);assert.equal((await r.json()).version,3);
console.log('PASS: extensionless HLS, split prefix, playlist rewrite, image response headers, HTML error, upstream 403, Range 416 retry, partial MP4, nested and initial host restrictions, health version');
