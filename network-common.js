/* Shared page/worker network helpers. */
(function(g){'use strict';
 const conf=g.YOUMU_NETWORK_CONFIG||{};
 function relayBase(value){if(!value)return '';const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('中转地址必须为 HTTPS 根地址，不能包含凭据、查询或片段');return u.href.replace(/\/+$/,'');}
 function config(settings={}){return {relayUrl:relayBase(settings.relayUrl??conf.relayUrl??''),mode:settings.networkMode||conf.mode||'auto'};}
 function target(raw,base){let u=new URL(raw,base||g.location.href);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('仅支持不含内嵌凭据的 HTTP/HTTPS 地址');return u;}
 function headers(obj){let out={};if(obj instanceof Headers)obj=Object.fromEntries(obj);if(Array.isArray(obj))obj=Object.fromEntries(obj);for(const [k,v] of Object.entries(obj||{})){if(v!=null&&!/^(host|connection|content-length|transfer-encoding|sec-.*|proxy-.*)$/i.test(k))out[k]=Array.isArray(v)?v.join(', '):String(v);}return out;}
 const restricted=/^(cookie|referer|origin|user-agent|accept-encoding)$/i;
 function directHeaders(h){return Object.fromEntries(Object.entries(headers(h)).filter(([k])=>!restricted.test(k)));}
 function route(raw,opts={},cfg={}){const url=target(raw),h=headers(opts.headers),method=String(opts.method||'GET').toUpperCase(),same=url.origin===g.location.origin||url.origin===new URL(g.location.href).origin,relay=!!cfg.relayUrl&&cfg.mode!=='direct'&&!same,unsafe=!['GET','HEAD','OPTIONS'].includes(method),requires=url.protocol==='http:'&&g.location.protocol==='https:'||Object.keys(h).some(k=>restricted.test(k));return {url:url.href,h,method,relay,first:relay&&(cfg.mode==='relay'||requires||unsafe),fallback:relay&&!unsafe,requires};}
 function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
 function packet(p,body){return JSON.stringify({url:p.url,method:p.method,headers:p.h,body:body==null?null:typeof body==='string'?body:{base64:b64(body instanceof Uint8Array?body:new Uint8Array(body))}});}
 function mediaUrl(raw,h,cfg,hls=false){let u=target(raw);if(!cfg.relayUrl||cfg.mode==='direct'||u.origin===new URL(g.location.href).origin){if(u.protocol==='http:'&&g.location.protocol==='https:')throw Error('HTTPS 页面不能访问 HTTP 媒体，请配置中转');return u.href;}let out=new URL(cfg.relayUrl+'/media');out.searchParams.set('url',u.href);if(hls)out.searchParams.set('hls','1');let safe={};for(const [k,v] of Object.entries(headers(h))){if(/^(cookie|authorization|.*token.*|.*key.*)$/i.test(k))throw Error('该媒体需要私密请求头，不能放入播放 URL；请选择其他有权访问的线路');if(/^(referer|origin|user-agent|accept|accept-language)$/i.test(k))safe[k]=v;else if(!/^range$/i.test(k))throw Error('该媒体含未支持的自定义请求头：'+k);}if(Object.keys(safe).length)out.searchParams.set('headers',JSON.stringify(safe));return out.href;}
 function message(p,e,cfg){return '网络连接失败（'+new URL(p.url).hostname+'）：'+(e.message||e)+'。'+(cfg.relayUrl?'请检查中转域名白名单、上游状态及 CORS。':'请检查 HTTPS、CORS、DNS，或在网络设置中配置自己的 HTTPS 中转。');}
 g.YoumuNet={config,relayBase,target,headers,directHeaders,route,packet,mediaUrl,message};
})(self);
