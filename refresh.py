"""Keep only dated titles and publisher links. Preserve recent data on partial outages."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlsplit
from html import unescape
import json, re, subprocess, xml.etree.ElementTree as ET
import os, tempfile

cache = Path(os.getenv('IDR_DATA','.data'))/'headlines.json'
cache.parent.mkdir(exist_ok=True,parents=True)
now = datetime.now(timezone.utc).timestamp()
sources = [('Mint','www.livemint.com',k,'/rss/'+k) for k in
           ('markets','economy','industry','money','companies','technology')]
sources += [('The Economic Times','economictimes.indiatimes.com',k,p) for k,p in {
    'enterprise':'/small-biz/rssfeeds/5575607.cms','industry':'/industry/rssfeeds/13352306.cms',
    'markets':'/markets/rssfeeds/1977021501.cms','economy':'/news/economy/rssfeeds/1373380680.cms'}.items()]
sources.append(('BBC','feeds.bbci.co.uk','world','/news/business/rss.xml'))

def fetch(config):
    name,host,topic,path = config
    try:
        data = subprocess.check_output(['curl','-fsS','--proto','=https','--max-time','15',
            '--max-filesize','5000000','https://'+host+path],timeout=18)
        if re.search(b'<!ENTITY|<!DOCTYPE',data,re.I): return []
        entries = ET.fromstring(data).findall('./channel/item')
    except (subprocess.SubprocessError,ET.ParseError,OSError):
        return []
    rows=[]
    for entry in entries:
        try:
            title=' '.join(re.sub('<[^>]+>','',unescape(entry.findtext('title'))).split())
            url=entry.findtext('link').strip()
            u=urlsplit(url)
            allowed=('www.bbc.co.uk','www.bbc.com') if name=='BBC' else (host,)
            stamp=int(parsedate_to_datetime(entry.findtext('pubDate')).timestamp())
            if u.scheme=='https' and u.netloc in allowed and 12<=len(title)<=220 and 0<=now-stamp<172800:
                summary=' '.join(re.sub('<[^>]+>','',unescape(entry.findtext('description') or '')).split())
                rows.append(dict(summary=summary[:800],title=title,url=url,time=stamp*1000,source=name,topic=topic))
        except (ValueError,AttributeError,OverflowError,TypeError):
            continue
    return rows

with ThreadPoolExecutor(6) as pool:
    rows=sum(pool.map(fetch,sources),[])
if not rows: raise SystemExit('No fresh headlines. Keeping existing snapshot.')
old=json.loads(cache.read_text()) if cache.exists() else []
unique={r['url']:r for r in old+rows if 0<=now-r['time']/1000<172800}
with tempfile.NamedTemporaryFile(mode='w',dir=cache.parent,delete=False) as f:
    json.dump(sorted(unique.values(),key=lambda r:-r['time']),f)
os.replace(f.name,cache)
print('Publisher links',len(unique),sorted({r['topic'] for r in unique.values()}))
