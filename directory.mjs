export const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const num=i=>String(i+1).padStart(2,'0')
export function mark(i){
 const shapes=[
  '<path d="M0 40V23h8v17zm11 0V11h8v29zm11 0V18h8v22zm11 0V0h7v40z"/>',
  '<path fill-rule="evenodd" d="M0 0h40v40H0zM8 8v24h24V8zM14 14h12v12H14z"/>',
  '<circle cx="20" cy="20" r="19"/><path fill="white" d="M0 18h40v4H0zM18 0h4v40h-4z"/>',
  '<path d="M0 40 20 0l20 40H30L20 20 10 40z"/>',
  '<path d="M0 40V17L12 5v12L25 5v12L40 2v38z"/>'
 ]
 const inset=i<5?'':i<10?'<path fill="white" d="M0 11h40v3H0z"/>':i<15?'<circle cx="12" cy="12" r="5" fill="white"/>':'<path fill="white" d="M0 30 30 0h5L0 35z"/>'
 return `<svg aria-hidden="true" viewBox="0 0 40 40" fill="currentColor"><g transform="rotate(${90*Math.floor(i/5)} 20 20)">${shapes[i%5]}${inset}</g></svg>`
}
export function page(title,content,color='#193e70',style=''){
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><link rel="stylesheet" href="/assets/business.css"></head><body style="--ink:${color}" ${style}><div class="bar"><div class="row"><a href="/directory">◩ &nbsp; Edition House</a><small>Business &nbsp; / &nbsp; English</small><a href="https://ramanoid.github.io/edition-house-preview/">Malayalam ↗</a></div></div><main>${content}</main><footer>Edition House &nbsp; / &nbsp; English business network <a href="/directory">All channels ↗</a></footer><script src="/assets/reader.js"></script></body></html>`
}
export function directory(brands){
 const coverage=[
  'Market moves, benchmark indices and the shares driving them.',
  'Board decisions, leadership changes and corporate strategy.',
  'India’s growth, inflation and currency in context.',
  'Startup funding, new ventures and the people building them.',
  'Factory output, capacity and industrial investment.',
  'Savings, salaries and the cost of running a household.',
  'Bank deposits, credit conditions and the cost of borrowing.',
  'Trade agreements, tariffs and the flow of goods.',
  'Power projects, fuel supplies and clean energy.',
  'Hiring, pay, workplace policy and job cuts.',
  'Mergers and acquisitions from first offer to closing.',
  'Software, chips and the business of emerging technology.',
  'Consumer brands, pricing and shopping habits.',
  'Costs, credit and operations for small firms.',
  'Share offerings, subscription windows and market debuts.',
  'Proposed rules and the decisions that shape business.',
  'Housing, commercial property and urban development.',
  'Carmakers, public transport and the airline industry.',
  'Tax changes, deadlines and who qualifies for relief.',
  'International business and the economies behind it.'
 ]
 const groups=['All channels','Finance','Companies','Industries','Economy']
 const group=[1,2,4,2,3,1,1,4,3,2,2,2,3,2,1,4,3,3,1,4]
 return page('Business channels | Edition House',`
 <div class="intro"><div><small>Network directory &nbsp; / &nbsp; 01 — 20</small><h1>Business channels</h1></div>
 <input id="find" type="search" placeholder="Search channels or topics" aria-label="Search channels or topics"></div>
 <nav id="filters">${groups.map((g,i)=>`<button aria-pressed="${!i}" data-group="${i}">${g}</button>`).join('')}<small id="count">20 channels</small></nav>
 <div class="directory">${brands.map(([slug,name,desk,angle,,color,mode],i)=>`
 <a class="channel ${mode}" style="--ink:${color}" href="/${slug}" data-group="${group[i]}">
 <div class="row">${mark(i)}<small>${num(i)} &nbsp; ↗</small></div>
 <h2>${esc(name)}</h2><small>${esc(desk)}</small><p>${esc(coverage[i])}</p></a>`).join('')}</div><p id="empty" hidden>No channels match. Try another topic or select All channels.</p>`)
}
