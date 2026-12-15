import base64
import json
import os
import re
import urllib.error
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from pathlib import Path

BASE='https://momkn.atlassian.net'
CACHE=Path(__file__).resolve().parent.parent.parent / '.uat_private' / 'confluence_cache.json'
ENV_FILE=Path(__file__).resolve().parent.parent / '.env'

def load_local_env():
    try:
        for line in ENV_FILE.read_text(encoding='utf8').splitlines():
            line=line.strip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            key,value=line.split('=',1)
            key=key.strip()
            value=value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key]=value
    except OSError:
        pass

class Text(HTMLParser):
    def __init__(self):
        super().__init__();self.parts=[]
    def handle_data(self,data):self.parts.append(data)
    def handle_starttag(self,tag,attrs):
        if tag in ('p','br','li','tr','h1','h2','h3'):self.parts.append('\n')

def request(path, params=None, auth=None):
    url=BASE+path+('?' + urlencode(params) if params else '')
    headers={'Accept':'application/json'}
    if auth:headers['Authorization']='Basic '+auth
    try:
        with urlopen(Request(url,headers=headers),timeout=25) as response:return json.load(response)
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f'Confluence returned HTTP {exc.code}') from exc
    except urllib.error.URLError as exc:
        raise RuntimeError('Could not connect to Confluence') from exc
    except TimeoutError as exc:
        raise RuntimeError('Confluence connection timed out') from exc

def releases_cache():
    try:return json.loads(CACHE.read_text(encoding='utf8'))
    except (OSError,ValueError):return {'success':True,'releases':[],'lastSync':None}

def sync_releases():
    load_local_env()
    email=os.getenv('CONFLUENCE_EMAIL','');token=os.getenv('CONFLUENCE_API_TOKEN','')
    if not email or not token:raise RuntimeError('Confluence credentials not configured in .env')
    auth=base64.b64encode((email+':'+token).encode()).decode()
    results=[];start=0
    while start<500:
        batch=request('/wiki/rest/api/content/search',{'cql':'space = "PH" AND type = page AND title ~ "Release"','start':start,'limit':50},auth)
        pages=batch.get('results',[])
        for page in pages:
            if not re.search(r'Release\s+Notes?\b',page.get('title',''),re.I):continue
            full=request('/wiki/rest/api/content/'+str(page['id']),{'expand':'body.storage,version'},auth)
            parser=Text();parser.feed(full.get('body',{}).get('storage',{}).get('value',''))
            title=full.get('title','');content=' '.join(parser.parts)
            version=re.search(r'(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{2}(?:\.\d+)?',title,re.I)
            results.append({'id':str(page['id']),'title':title,'version':version.group() if version else '', 'status':'', 'content':content,'jiraIssues':sorted(set(re.findall(r'\b[A-Z][A-Z0-9]+-\d+\b',content))),'url':BASE+'/wiki/spaces/PH/pages/'+str(page['id']),'updatedAt':full.get('version',{}).get('when','')})
        start+=len(pages)
        if len(pages)<50:break
    from datetime import datetime,timezone
    result={'success':True,'releases':results,'lastSync':datetime.now(timezone.utc).isoformat()}
    CACHE.parent.mkdir(parents=True,exist_ok=True)
    temp=CACHE.with_suffix('.tmp');temp.write_text(json.dumps(result,ensure_ascii=False),encoding='utf8');temp.replace(CACHE)
    return result

def bulk_ai(data):
    provider=data.get('provider');note=str(data.get('note','')).strip();count=max(1,min(50,int(data.get('count',5))))
    if not note:raise ValueError('Requirement is required')
    if provider=='copilot':raise RuntimeError('Microsoft Copilot provider requires a configured supported Microsoft API; no credentials or endpoint are configured.')
    if provider!='gemini':raise ValueError('Unsupported AI provider')
    key=os.getenv('GEMINI_API_KEY','')
    if not key:raise RuntimeError('Gemini API key is not configured')
    model=os.getenv('GEMINI_MODEL','gemini-2.5-flash')
    prompt=f'Generate exactly {count} distinct UAT test cases for: {note}. Return a JSON array of objects with title, priority, description, preconditions, steps (array of strings), expectedResult. No markdown.'
    req=Request('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',data=json.dumps({'contents':[{'parts':[{'text':prompt}]}],'generationConfig':{'responseMimeType':'application/json'}}).encode(),headers={'Content-Type':'application/json','x-goog-api-key':key},method='POST')
    with urlopen(req,timeout=90) as response:payload=json.load(response)
    parsed=json.loads(payload['candidates'][0]['content']['parts'][0]['text'])
    if not isinstance(parsed,list):raise RuntimeError('AI response was not a list')
    return {'success':True,'testCases':parsed[:count]}
