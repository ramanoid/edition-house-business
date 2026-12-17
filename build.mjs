import {readFileSync,writeFileSync,mkdirSync,existsSync,cpSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname} from 'node:path'
import {portal,digest} from './portals.mjs'
import {directory,esc} from './directory.mjs'
import {categories} from './editions.mjs'
const json=f=>JSON.parse(readFileSync(f)),optional=f=>existsSync(f)?json(f):[]
const brands=json('brands.json'),prefix='/edition-house-business',base='https://ramanoid.github.io'+prefix
const sources={'Mint':['www.livemint.com'],'BBC':['www.bbc.co.uk','www.bbc.com'],'The Economic Times':['economictimes.indiatimes.com']}
const incoming=['industry','markets','economy'].flatMap(k=>optional('inputs/'+k+'.json'))
const seen=new Set(),archive=[]
for(const r of [...optional('previous.json'),...incoming]){
 if(!r||!Object.hasOwn(categories,r.topic)||!Object.hasOwn(sources,r.source)||!Number.isSafeInteger(r.time)||r.time>Date.now()||r.time<Date.now()-45*86400000)continue
 if(![r.headline,r.body,r.url].every(t=>typeof t==='string'&&t.length>10&&t.length<1000&&!/[<>]/.test(t)))continue
 const u=new URL(r.url)
 if(u.protocol!=='https:'||!sources[r.source].includes(u.host)||u.username||u.password)continue
 if(r.id!==createHash('sha256').update(r.url).digest('hex').slice(0,16)||seen.has(r.id))continue
 seen.add(r.id);archive.push(r)
}
archive.sort((a,b)=>b.time-a.time)
archive.splice(90)
const updated=new Date().toISOString(),run=process.env.GITHUB_RUN_ID
const rows=json('.data/headlines.json')
if(brands.length!==20||rows.length<18||new Set(rows.map(x=>x.topic)).size<4)throw Error('Insufficient coverage, retain last deployment')
rmSync('site',{recursive:true,force:true})
cpSync('assets','site/assets',{recursive:true})
function write(path,body){
 const out='site'+path
 mkdirSync(dirname(out),{recursive:true})
 writeFileSync(out,body)
}
function html(path,body){
 const page=body.replace(/(href|action|src)="(\/[^"]*)"/g,(_,key,path)=>{
  const [raw,q]=path.split('?')
  const route=raw==='/directory'?'/':raw+(/\.(xml|js|css)$/.test(raw)?'':'/')
  return key+'="'+prefix+route+(q?'?'+q:'')+'"'
 })
 if(/127\.0\.0\.1|Editorial desk|\/publish"|\/api"|\/withdraw"/.test(page))throw Error('Private route')
 write(path+'/index.html',page)
}
html('',directory(brands))
const releases=optional('releases.json')
const leads={}
for(const [slug,,,,,,,,topic,pattern] of brands){
 const root='/'+slug
 const match=new RegExp('\\b(?:'+pattern+')','i')
 const score=r=>Number(r.topic===topic)*2+Number(match.test(r.headline))*3+Math.max(0,8-(Date.now()-r.time)/21600000)
 const stories=archive.map(r=>({created:r.time,story:{...r,category:r.topic,editions:{[slug]:r}}}))
 const ordered=[...stories].sort((a,b)=>score(b.story)-score(a.story)||b.created-a.created)
 const links=digest(topic,pattern).slice(0,18)
 if(links.length!==18)throw Error(slug+' missing headlines')
 leads[slug]=links[0].url
 for(const tail of ['','/about','/saved','/feed.xml','/sitemap.xml',...releases.map(r=>'/story/'+r.story.id),...archive.map(s=>'/story/'+s.id)]){
  const path=root+tail
  const {html:page,xml}=portal(new URL(path,base),brands,[...releases,...(tail?stories:ordered)],null,base)
  if(xml){
   const extra=links.map(r=>'<item><title>'+esc(r.title)+' — '+esc(r.source)+'</title><link>'+esc(r.url)+'</link><guid>'+esc(r.url)+'</guid><pubDate>'+new Date(r.time).toUTCString()+'</pubDate></item>').join('')
   write(path,xml.replace('</channel>',()=>extra+'</channel>'))
  }else html(path,page.replace('RSS and bookmarks cover Edition House reports only.','RSS includes publisher links. Bookmarks cover Edition House reports only.'))
 }
}
write('/archive.json',JSON.stringify(archive))
const stats={updated,run,channels:brands.length,headlines:rows.length,topics:[...new Set(rows.map(r=>r.topic))],sources:[...new Set(rows.map(r=>r.source))],distinctLeads:new Set(Object.values(leads)).size,briefs:archive.length,accepted:incoming.filter(r=>seen.has(r.id)).length}
console.log(stats)
write('/refresh.json',JSON.stringify(stats))
