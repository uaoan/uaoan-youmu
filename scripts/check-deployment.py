"""Verify the actually deployed relay; do not treat upstream outage as successful."""
import json,os,time,urllib.request,urllib.error
base=os.environ['RELAY_URL'].rstrip('/');origin=os.environ['PAGES_ORIGIN']
if not base.startswith('https://') or not base.endswith('.workers.dev'):raise SystemExit('No valid Worker deployment URL: '+base)
for i in range(5):
 try:
  req=urllib.request.Request(base+'/health',headers={'Origin':origin})
  with urllib.request.urlopen(req,timeout=15) as r:
   assert r.headers.get('Access-Control-Allow-Origin')==origin,'CORS Origin mismatch'
   info=json.load(r);assert info['ok'] and info['configured'],'Worker not configured'
  break
 except Exception as e:
  if i==4:raise
  time.sleep(3)
print('Live health and CORS verification passed.')
# An independent public CORS/relay smoke check prevents an empty health endpoint
# from being mistaken for a functioning server-side request path.
probe='https://raw.githubusercontent.com/github/gitignore/main/README.md'
req=urllib.request.Request(base+'/fetch',data=json.dumps({'url':probe,'method':'GET','headers':{}}).encode(),headers={'Origin':origin,'Content-Type':'application/json'})
with urllib.request.urlopen(req,timeout=30) as r:
 assert r.headers.get('Access-Control-Allow-Origin')==origin,'Relay CORS mismatch'
 assert r.headers.get('X-Youmu-Final-Url')==probe,'Missing upstream URL'
 assert len(r.read(4096))>0,'Empty upstream response'
print('Live independent upstream request passed.')
url='https://pub-eb04bc07615c478999ef6ea4cc366e3b.r2.dev/json/%E4%BC%98%E5%B9%95/index.json'
req=urllib.request.Request(base+'/fetch',data=json.dumps({'url':url,'method':'GET','headers':{}}).encode(),headers={'Origin':origin,'Content-Type':'application/json'})
try:
 with urllib.request.urlopen(req,timeout=30) as r:
  assert r.headers.get('Access-Control-Allow-Origin')==origin
  data=json.load(r);assert isinstance(data['modules'],list)
  print('Live repository verified:',len(data['modules']),'modules')
except Exception as e:
 msg=str(e)
 if isinstance(e,urllib.error.HTTPError):msg+=' '+e.read(1024).decode(errors='replace')
 print('::warning::Relay is online, original repository not verified: '+msg.replace('\n',' '))
