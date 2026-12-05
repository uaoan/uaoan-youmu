"""Generate deployment-only settings, never expose Cloudflare credentials."""
import hashlib,json,os,re,sys,pathlib,urllib.parse
root=pathlib.Path(__file__).resolve().parents[1]
base_hosts='pub-eb04bc07615c478999ef6ea4cc366e3b.r2.dev,raw.githubusercontent.com,cdn.jsdelivr.net,fastly.jsdelivr.net,api.dandanplay.net'
def origin(value):
 u=urllib.parse.urlsplit(value)
 if u.scheme!='https' or not u.hostname or u.username or u.password or u.port or u.path not in ('','/') or u.query or u.fragment: raise SystemExit('Expected HTTPS origin: '+value)
 return f'https://{u.hostname}'
if sys.argv[1]=='worker':
 repo=os.environ['GITHUB_REPOSITORY']; site=origin(os.environ['PAGES_ORIGIN']); hosts=[]
 for h in re.split(r'[,\s]+',base_hosts+','+os.environ.get('EXTRA_HOSTS','')):
  h=h.lower().strip()
  if not h:continue
  if not re.fullmatch(r'(?:\*\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+',h) or h.startswith(('*.',)) and len(h.split('.'))<3 or re.match(r'^\d+\.',h) or h.endswith(('.local','.internal','.localhost','.test','.invalid','.onion')):raise SystemExit('Invalid upstream host: '+h)
  if h not in hosts:hosts.append(h)
 name='youmu-'+hashlib.sha256(repo.lower().encode()).hexdigest()[:16]
 conf={'name':name,'main':'worker.mjs','compatibility_date':'2026-01-01','workers_dev':True,'vars':{'ALLOWED_ORIGINS':site,'ALLOWED_HOSTS':','.join(hosts)}}
 (root/'relay/wrangler.generated.json').write_text(json.dumps(conf,indent=2)+'\n');print('Worker:',name,'Pages:',site,'Allowed hosts:',','.join(hosts))
elif sys.argv[1]=='site':
 relay=origin(os.environ['RELAY_URL']);site=origin(os.environ['PAGES_ORIGIN']);out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
 if not relay.endswith('.workers.dev'):raise SystemExit('Expected real workers.dev deployment URL, got '+relay)
 conf={'relayUrl':relay,'repositoryUrl':'','mode':'relay','managed':True,'deployment':os.environ.get('GITHUB_SHA','local')}
 (out/'network-config.js').write_text('self.YOUMU_NETWORK_CONFIG = '+json.dumps(conf)+';\n');print('Configured public relay:',relay)
