"""Refresh a real repository snapshot at build time; never invent module data."""
import json, re, time, urllib.request, pathlib
url='https://pub-eb04bc07615c478999ef6ea4cc366e3b.r2.dev/json/%E4%BC%98%E5%B9%95/index.json'
with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Youmu-Web-Repository-Snapshot/2'}),timeout=25) as r:
    data=json.loads(r.read(8*1024*1024+1))
items=data['modules']; assert isinstance(items,list)
ids=[x['id'] for x in items]; assert all(re.fullmatch(r'[a-z0-9_-]{1,32}',x) for x in ids) and len(ids)==len(set(ids))
p=pathlib.Path(__file__).resolve().parents[1]/'repository-index.json'
if p.exists() and json.loads(p.read_text()).get('modules')==items: print('Repository unchanged'); exit()
data['snapshotAt']=int(time.time()*1000); p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Saved',len(items),'modules')
