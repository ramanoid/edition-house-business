const {root,story,view}=document.body.dataset
const key='saved-'+root
const read=()=>new Set(JSON.parse(localStorage.getItem(key)||'[]'))
const $=s=>document.querySelector(s)
if(story){
 const update=()=>$('#save').textContent=read().has(story)?'Saved ✓':'Save'
 update()
 $('#save').onclick=()=>{const ids=read();if(!ids.delete(story))ids.add(story);localStorage.setItem(key,JSON.stringify([...ids]));update()}
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#copy').textContent='Copied ✓'}catch{prompt('Link',location.href)}}
 $('#size').onclick=()=>$('#size').textContent=$('.prose').classList.toggle('large')?'A −':'A +'
}
if(view==='saved'){
 const ids=read()
 for(const a of document.querySelectorAll('[data-id]'))if(!ids.has(a.dataset.id))a.remove()
 $('#none').hidden=Boolean($('.tile'))
}
if($('#filters')){
 let group='0'
 const filter=()=>{
  let n=0
  for(const a of document.querySelectorAll('.channel')){
   a.hidden=(group!=='0'&&a.dataset.group!==group)||!a.textContent.toLowerCase().includes($('#find').value.toLowerCase().trim())
   if(!a.hidden)n++
  }
  $('#count').textContent=n+' channel'+(n===1?'':'s')
  $('#empty').hidden=n>0
 }
 $('#find').oninput=filter
 for(const b of document.querySelectorAll('#filters button'))b.onclick=()=>{
  group=b.dataset.group
  for(const btn of document.querySelectorAll('#filters button'))btn.setAttribute('aria-pressed',btn===b)
  filter()
 }
}
if(root&&!view){
 const params=new URLSearchParams(location.search)
 const q=(params.get('q')||'').trim().toLowerCase().slice(0,100),cat=params.get('cat')
 const form=$('form'),home=$('nav a')
 form.querySelector('input').value=q
 if(q||cat){
  home.removeAttribute('aria-current')
  for(const a of document.querySelectorAll('.extra'))a.classList.remove('extra')
  for(const a of document.querySelectorAll('nav a'))if(cat&&new URL(a.href).searchParams.get('cat')===cat)a.setAttribute('aria-current','page')
  for(const a of document.querySelectorAll('.grid a'))if((cat&&a.dataset.topic!==cat)||!a.textContent.toLowerCase().includes(q))a.remove()
  for(const grid of document.querySelectorAll('.grid'))if(!grid.children.length){grid.previousElementSibling.remove();grid.remove()}
  if(!$('.grid')){
   const p=document.createElement('p')
   p.textContent='No matches in this edition. Try another section or return home.'
   $('main').append(p)
  }
 }
}
