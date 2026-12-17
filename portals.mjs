import {readFileSync,existsSync} from 'node:fs'
import {categories} from './editions.mjs'
import {page,esc,mark,num} from './directory.mjs'
const date=time=>new Date(time).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST'
export function digest(topic,pattern){
 const file=(process.env.IDR_DATA||'.data')+'/headlines.json'
 const rows=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[]
 const match=new RegExp('\\b(?:'+pattern+')','i')
 const score=r=>Number(r.topic===topic)*2+Number(match.test(r.title))*3
 return rows.filter(r=>Date.now()-r.time<172800000).sort((a,b)=>score(b)-score(a)||b.time-a.time)
}
export function portal(url,brands,stories,sample,base){
 const [,slug,view='',id,...rest]=url.pathname.split('/')
 const i=brands.findIndex(b=>b[0]===slug)
 if(i<0||rest.length||!['','story','saved','about','feed.xml','sitemap.xml'].includes(view)||(id&&view!=='story'))return
 const [,name,desk,angle,kicker,color,mode,,topic,pattern]=brands[i]
 const root='/'+slug,link=s=>root+'/story/'+s.id
 const items=stories.map(({story:s,created})=>({...s.editions[slug],id:s.id,source:s.source,caption:s.caption,time:created,url:s.url,owner:s.owner,topic:s.category||'business'}))
 const story=items.find(s=>s.id===id)
 if(view==='story'&&!story)return
 if(view==='sitemap.xml')return {xml:'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[root,root+'/about',...items.map(link)].map(p=>'<url><loc>'+base+p+'</loc></url>').join('')+'</urlset>'}
 if(view==='feed.xml')return {xml:`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(name)}</title><link>${base+root}</link><language>en</language><description>${esc(desk)} | Edition House</description>${items.slice(0,50).map(s=>`<item><title>${esc(s.headline)}</title><link>${base+link(s)}</link><guid>${base+link(s)}</guid><pubDate>${new Date(s.time).toUTCString()}</pubDate><description>${esc(s.body)}</description></item>`).join('')}</channel></rss>`}
 const q=(url.searchParams.get('q')||'').trim().slice(0,100),cat=url.searchParams.get('cat')||''
 const matches=s=>(!cat||cat===s.topic)&&[s.title,s.headline,s.body,s.source].join(' ').toLowerCase().includes(q.toLowerCase())
 const picture=s=>s.caption?`<img src="/photos/${s.id}" alt="${esc(s.caption)}">`:''
 const card=s=>`<a class="tile" data-topic="${s.topic}" data-id="${s.id}" href="${link(s)}">${picture(s)}<small>${categories[s.topic]} · ${date(s.time)}</small><h2>${esc(s.headline)}</h2><p>${esc(s.body.split('\n')[0])}</p></a>`
 const external=(r,j)=>`<a class="external${j>=18?' extra':''}" data-topic="${r.topic}" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer"><small>${esc(r.source)} ↗ &nbsp; / &nbsp; ${categories[r.topic]}</small><h2>${esc(r.title)}</h2><time>${date(r.time)}</time></a>`
 const disclosure='Edition House publishes 20 English business channels. Versions of one report share a source and do not count as independent confirmation.'
 let content=''
 if(story){
  content=`<article><small>${categories[story.topic]} · ${date(story.time)}</small><h1>${esc(story.headline)}</h1><div class="tools"><button id="save">Save</button><button id="copy">Copy link</button><button id="size">A +</button><button onclick="print()">Print</button></div>${picture(story)}${story.caption?'<figcaption>'+esc(story.caption)+'</figcaption>':''}<div class="prose">${story.body.split(/\n\n+/).map(p=>'<p>'+esc(p)+'</p>').join('')}</div><aside>Source · ${story.owner?'Submission to Edition House · <a href="https://chargemod.com/journey">ChargeMOD timeline ↗</a> · <a href="https://www.chargemod.com/become-a-channel-partner">Partner programme ↗</a> · AI-assisted edition':`<a href="${esc(story.url)}" target="_blank" rel="noopener noreferrer">${esc(story.source)} ↗</a> · AI-assisted single-source brief`}<p>${disclosure}</p></aside></article>`
 }else if(view==='about'){
  content=`<article><h1>About ${esc(name)}</h1><h2>${esc(desk)}</h2><p>Our editorial approach is to ${esc(angle[0].toLowerCase()+angle.slice(1))}.</p><p>${disclosure} Our editors use AI assistance to prepare editions.</p><p>Publisher headlines link directly to the original outlets. We select links by topic and keywords, so related business coverage may also appear. Cloud updates are scheduled every six hours. Briefs use automated checks and can contain errors. RSS and bookmarks cover Edition House reports only.</p></article>`
 }else if(view==='saved'){
  content='<h2>Saved reports</h2><div class="grid">'+items.map(card).join('')+'</div><p id="none">Save an Edition House report to read it here on this browser.</p>'
 }else{
  const own=items.filter(r=>!r.owner&&matches(r)),ranked=digest(topic,pattern).filter(matches)
  const rows=[...new Set([...ranked.slice(0,18),...Object.keys(categories).flatMap(k=>ranked.filter(r=>r.topic===k).slice(0,12))])]
  const match=new RegExp('\\b(?:'+pattern+')','i')
  const related=own.filter(r=>(r.topic===topic||match.test(r.headline))&&Date.now()-r.time<172800000)
  const briefs=related.length?related.slice(0,3):own.slice(0,3)
  const section=briefs.length?`<h3>${related.length?kicker:'Across the network'} · Edition House</h3><div class="grid">${briefs.map(card).join('')}</div>`:''
  const publisher=(list,label)=>`<h3>${label} <span>Original sources ↗</span></h3><div class="grid headlines">${list.join('')}</div>`
  const links=rows.map(external)
  const submitted=items.filter(r=>r.owner&&matches(r))
  const priority=submitted.length?`<h3>Featured report · Edition House</h3><div class="grid">${submitted.map(card).join('')}</div>`:''
  content=related.length?section+publisher(links,'Publisher headlines'):publisher(links.slice(0,3),kicker)+section+publisher(links.slice(3),'More headlines')
  content=priority+content
 }
 const header=`<header class="row"><a class="brand" href="${root}">${mark(i)}${esc(name)}</a><small>${num(i)} / ${esc(desk)}</small><form action="${root}"><input name="q" type="search" placeholder="Search coverage" aria-label="Search coverage" value="${esc(q)}"></form></header>
 <nav><a href="${root}" ${!cat&&!view&&!q?'aria-current="page"':''}>Home</a>${Object.entries(categories).filter(([key])=>key!=='business'||items.some(s=>s.topic===key)).map(([k,v])=>`<a href="${root}?cat=${k}" ${cat===k?'aria-current="page"':''}>${v}</a>`).join('')}<a href="${root}/saved">Saved</a><a href="${root}/about">About</a><a href="${root}/feed.xml">RSS</a></nav>`
 return {html:page((story?.headline||desk)+' | '+name,header+content,color,`class="${mode}" data-root="${slug}" data-view="${view}" data-story="${story?.id||''}"`)}
}
