'use strict';
const $=s=>document.querySelector(s)
const make=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
const button=(title,action,cls='')=>{const b=make('button',title,cls);b.type='button';b.onclick=action;return b}
document.querySelectorAll('.logo').forEach(n=>n.append($('#brand').content.cloneNode(true)))
let state,fields,content,setup,dirty=false,section='Branding',busy=false,timer
const msg=text=>{const box=$('#toast');box.hidden=false;box.textContent=text;clearTimeout(timer);timer=setTimeout(()=>box.hidden=true,6000)}
const date=s=>new Date(s).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})
async function api(action,args={}){
  const r=await fetch('/api/admin',action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...args})}:{cache:'no-store'})
  const data=await r.json().catch(()=>({error:'Could not read the server response. Refresh and try again.'}))
  if(!r.ok||data.error)throw Error(data.error||'Could not complete this request.')
  return data
}
async function start(){
  try{
    const account=await api()
    if(account.signed)return await openEditor()
    setup=account.setup
    $('#welcome').textContent=setup?'Set up your account.':'Welcome back.'
    $('#instruction').textContent=setup?'Use the private setup code and choose a password of at least 12 characters.':'Sign in to manage the website and view enquiries.'
    $('#pwLabel').textContent=setup?'New password':'Password'
    $('#enter').textContent=setup?'Create password':'Sign in'
    for(const key of ['code','repeat']){
      $('#'+key).hidden=!setup
      $('#login').elements[key].required=setup
    }
    if(setup)$('#login').elements.password.autocomplete='new-password'
    if(!account.configured)throw Error('Account setup is available on the production website only.')
    $('fieldset').disabled=false
  }catch(e){$('#error').textContent=e.message}
}
$('#login').onsubmit=async e=>{
  e.preventDefault()
  const body=Object.fromEntries(new FormData(e.target))
  if(setup&&body.password!==body.repeat){$('#error').textContent='The passwords do not match.';return}
  $('#error').textContent=''
  $('#enter').disabled=true
  try{
    await api(setup?'setup':'login',body)
    e.target.reset()
    await openEditor()
  }catch(err){$('#error').textContent=err.message}
  finally{$('#enter').disabled=false}
}
async function openEditor(){
  const loaded=await api('load')
  state=loaded.state;fields=loaded.fields;content=structuredClone(state.draft||state.live)
  $('#gate').hidden=true;$('#workspace').hidden=false
  $('nav').replaceChildren();$('#sections').replaceChildren()
  const sections=[...new Set(fields.map(f=>f.section)),'Enquiries']
  for(const item of sections){
    $('nav').append(button(item,()=>show(item)))
    $('#sections').add(new Option(item,item))
  }
  $('#sections').onchange=e=>show(e.target.value)
  show(section)
}
function status(){
  $('#state').textContent=dirty?'Unsaved changes':state.draft?'Draft saved':state.published?'Live · '+date(state.published):'Live website'
}
function changed(){dirty=true;status()}
function input(label,val,kind,limit,update){
  const wrap=make('label',label)
  const n=make(['area','lines'].includes(kind)?'textarea':'input')
  n.value=val;n.maxLength=limit
  if(n.tagName==='TEXTAREA')n.rows=Math.max(3,Math.min(12,Math.ceil(val.length/69)+1))
  if(kind==='number')n.inputMode='numeric'
  if(kind==='image')n.placeholder='Original artwork · add a URL or upload a file'
  n.oninput=()=>{update(n.value);changed()}
  wrap.append(n)
  return wrap
}
function openingControl(f,box){
  const wrap=make('label','','opening-toggle')
  const n=make('input')
  n.type='checkbox'
  n.checked=content[f.key]!=='off'
  n.onchange=()=>{content[f.key]=n.checked?'on':'off';changed()}
  wrap.append(n,make('span',f.label))
  box.append(wrap,make('p','Play a short logo reveal when the homepage opens. Select Preview to watch it. People who prefer reduced motion skip the animation.','muted'))
}

function picture(f,box){
  const logo=f.key==='siteLogo'
  const row=make('div','','row'),choose=make('input'),image=make('img')
  choose.type='file';choose.accept='image/jpeg,image/png,image/webp';choose.hidden=true
  image.alt=logo?'Selected website logo':'Selected image'
  const sample=make('div','','logo-sample')
  if(logo){
    sample.append($('#brand').content.cloneNode(true),image)
    box.append(make('h2','Website logo'),make('p','One logo appears in the header, footer and opening animation. A wide image with a transparent background works best.','muted'),sample)
  }
  const refresh=()=>{
    const src=content[f.key]
    image.hidden=!/^(https:\/\/|\/api\/media\?file=)/.test(src)
    if(!image.hidden)image.src=src;else image.removeAttribute('src')
    if(logo)sample.querySelector('svg').style.display=image.hidden?'block':'none'
  }
  const field=input(logo?'Logo URL or uploaded image path':f.label,content[f.key],f.type,f.limit,v=>{content[f.key]=v;refresh()})
  const set=v=>{field.querySelector('input').value=v;content[f.key]=v;changed();refresh()}
  const title=logo?'Upload logo':'Upload image'
  const upload=button(title,()=>choose.click(),logo?'primary':'')
  choose.onchange=async()=>{
    const file=choose.files[0]
    if(!file)return
    choose.value=''
    if(file.size>2097152)return msg('Choose an image under 2 MB.')
    upload.textContent='Uploading…';upload.disabled=true
    if(logo)$('#tools').inert=true
    try{
      if(logo){
        const test=new Image()
        test.src=URL.createObjectURL(file)
        try{await test.decode()}catch{throw Error('This logo could not be opened. Choose a PNG, JPEG or WebP.')}
        finally{URL.revokeObjectURL(test.src)}
      }
      const encoded=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(Error('Cannot read image.'));reader.readAsDataURL(file)})
      const result=await api('upload',{file:encoded})
      set(result.url)
      msg('Image uploaded. Save the draft or publish your changes.')
    }catch(e){msg(e.message)}finally{upload.textContent=title;upload.disabled=false;if(logo)$('#tools').inert=false}
  }
  row.append(choose,upload,button('Use original',()=>set('')),make('span','PNG, JPG or WebP · 2 MB maximum','muted'))
  if(logo){
    const more=make('details')
    more.append(make('summary','Image link'),field)
    box.append(row,more)
  }else box.append(field,image,row)
  refresh()
}
function panel(title){
  const box=make('section','','panel')
  if(title)box.append(make('h2',title))
  $('#content').append(box)
  return box
}
function faqEditor(){
  const items=content.faq
  $('#extras').append(button('Add question',()=>{
    if(items.length>=50)return msg('You can publish up to 50 questions.')
    items.unshift({q:'',a:'',topics:'planning'});changed();show('FAQs')
    $('#content section:nth-child(2) input')?.focus()
  }))
  items.forEach((item,i)=>{
    const box=panel('Question '+(i+1))
    box.append(input('Question',item.q,'text',250,v=>item.q=v),input('Answer',item.a,'area',2000,v=>item.a=v))
    const label=make('label','Topic'),sel=make('select')
    for(const [id,title] of Object.entries({planning:'Planning',events:'Events & AV',exhibitions:'Exhibitions','planning exhibitions':'Planning and exhibitions','planning events':'Planning and events','events exhibitions':'Events and exhibitions','planning events exhibitions':'All topics'}))sel.add(new Option(title,id))
    if(!Array.from(sel.options).some(o=>o.value===item.topics))sel.add(new Option(item.topics,item.topics))
    sel.value=item.topics;sel.onchange=()=>{item.topics=sel.value;changed()};label.append(sel);box.append(label)
    const row=make('div','','row')
    const move=at=>{items.splice(at,0,items.splice(i,1)[0]);changed();show('FAQs',false)}
    if(i)row.append(button('Move up',()=>move(i-1)))
    if(i<items.length-1)row.append(button('Move down',()=>move(i+1)))
    if(items.length>1)row.append(button('Remove',()=>{if(confirm('Remove this question from the draft?')){items.splice(i,1);changed();show('FAQs',false)}},'danger'))
    box.append(row)
  })
}
let inboxLoad=0
async function loadInbox(cursor){
  const seq=++inboxLoad
  const note=make('p','Loading enquiries…')
  $('#content').append(note)
  try{
    const results=await api('inbox',{cursor})
    if(seq!==inboxLoad||section!=='Enquiries')return
    note.remove()
    if(!results.items.length&&!cursor)panel('No enquiries yet').append(make('p','New project briefs from the website will appear here.'))
    for(const item of results.items){
      const box=panel(item.name)
      const address=make('a',item.email);address.href='mailto:'+encodeURIComponent(item.email).replace('%40','@')
      box.append(address,make('p',item.service+' · '+date(item.created),'muted'),make('p',item.message,'message'))
      const row=make('div','','row')
      row.append(button('Delete enquiry',async()=>{
        if(!confirm('Permanently delete this enquiry?'))return
        try{await api('delete',{id:item.id});show('Enquiries')}catch(e){msg(e.message)}
      },'danger'));box.append(row)
    }
    if(results.cursor){
      const next=button('Load older enquiries',()=>{next.remove();loadInbox(results.cursor)})
      $('#content').append(next)
    }
  }catch(e){note.textContent=e.message}
}
function show(name,scroll=true){
  section=name
  if(scroll)window.scrollTo(0,0)
  $('#sections').value=name;$('#title').textContent=name
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-current',String(b.textContent===name))
  for(const id of ['content','extras','restore'])$('#'+id).replaceChildren()
  $('#tools').hidden=name==='Enquiries'
  $('#kicker').textContent=name==='Enquiries'?'Private inbox':'Website content'
  status()
  if(name==='Enquiries'){
    $('#extras').append(button('Refresh',()=>show(name)))
    loadInbox()
    return
  }
  let last,box
  for(const f of fields.filter(f=>f.section===name)){
    if(f.group!==last){last=f.group;box=panel(last)}
    if(f.type==='switch')openingControl(f,box)
    else if(f.type==='image')picture(f,box)
    else box.append(input(f.label,content[f.key],f.type,f.limit,v=>content[f.key]=v))
    if(f.key==='email')box.append(make('p','This changes the public contact link. Form notifications still go to hello@happywitevents.com.','muted'))
  }
  if(name==='FAQs')faqEditor()
  const restore=(copy,what)=>{if(confirm('Replace the entire working draft with '+what+'? The public site will stay unchanged until you publish.')){content=structuredClone(copy);changed();show(name)}}
  if(state.previous)$('#restore').append(button('Load previous version',()=>restore(state.previous,'the previous published version')))
  $('#restore').append(button('Reload live content',()=>restore(state.live,'the current live version')))
}
async function save(action){
  if(busy||action==='publish'&&!confirm('Publish the entire draft to happywitevents.com?'))return
  busy=true
  $('#workspace').inert=true
  try{
    const result=await api(action,{content,version:state.version})
    if(action==='preview'){
      $('#viewer iframe').srcdoc=result.html
      $('#viewer').showModal()
    }else{
      state=result.state;dirty=false;status()
      msg(action==='publish'?'Published. Allow 15 seconds for the live site to update.':'Draft saved. The live site is unchanged.')
      show(section,false)
    }
  }catch(e){msg(e.message)}finally{busy=false;$('#workspace').inert=false}
}
for(const action of ['save','preview','publish'])$('#'+action).onclick=()=>save(action)
$('#close').onclick=()=>$('#viewer').close()
$('#viewer').onclose=()=>$('#viewer iframe').srcdoc=''
$('#change').onclick=$('#mobile-pw').onclick=()=>{$('#passwordForm').reset();$('#password p').textContent='';$('#password').showModal()}
$('#cancel').onclick=()=>$('#password').close()
$('#passwordForm').onsubmit=async e=>{
  e.preventDefault()
  const body=Object.fromEntries(new FormData(e.target))
  try{
    if(body.password!==body.repeat)throw Error('The new passwords do not match.')
    await api('password',body);e.target.reset();$('#password').close();msg('Password updated.')
  }catch(err){$('#password p').textContent=err.message}
}
$('#out').onclick=$('#mobile-out').onclick=async()=>{
  if(dirty&&!confirm('Sign out and lose unsaved changes?'))return
  try{await api('logout');dirty=false;location.replace('/admin')}catch(e){msg(e.message)}
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
start()
