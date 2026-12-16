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
  const sections=[...new Set([...fields.map(f=>f.section).filter(n=>!discoverySections.includes(n)),'Newsroom',...discoverySections]),'Enquiries']
  for(const item of sections){
    if(item==='SEO')$('nav').append(make('small','Search visibility','nav-title'))
    const caption=({SEO:'SEO · Search',AEO:'AEO · FAQs',GEO:'GEO · AI search'})[item]||item
    const b=button(caption,()=>show(item))
    b.value=item
    $('nav').append(b)
    $('#sections').add(new Option(caption,item))
  }
  $('#sections').onchange=e=>show(e.target.value)
  const requested=location.hash.slice(1).toUpperCase()
  show(requested==='NEWSROOM'?'Newsroom':discoverySections.includes(requested)?requested:section)
}
function status(){
  $('#state').textContent=dirty?'Unsaved changes':state.draft?'Draft saved':state.published?'Live · '+date(state.published):'Live website'
}
function changed(){dirty=true;status();refreshPreview()}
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

function picture(f,box,target=content){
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
    const src=target[f.key]
    image.hidden=!/^(https:\/\/|\/api\/media\?file=)/.test(src)
    if(!image.hidden)image.src=src;else image.removeAttribute('src')
    if(logo)sample.querySelector('svg').style.display=image.hidden?'block':'none'
  }
  const field=input(logo?'Logo URL or uploaded image path':f.label,target[f.key],f.type,f.limit,v=>{target[f.key]=v;refresh()})
  const set=v=>{field.querySelector('input').value=v;target[f.key]=v;changed();refresh()}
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
  row.append(choose,upload,button(target===content?'Use original':'Use site default',()=>set('')),make('span','PNG, JPG or WebP · 2 MB maximum','muted'))
  if(logo){
    const more=make('details')
    more.append(make('summary','Image link'),field)
    box.append(row,more)
  }else box.append(field,image,row)
  refresh()
}
function newsroomEditor(){
  const list=content.news
  const intro=panel('Press releases')
  intro.append(make('p','The homepage and newsroom show the newest releases first. Save a draft to keep changes private. Publish updates the whole website.','muted'))
  const row=make('div','','row')
  const add=button('Add release',()=>{
    if(list.length>=40)return msg('The newsroom holds up to 40 releases.')
    list.unshift({title:'',date:'',source:'',url:'',slug:'',summary:'',body:'',image:'',alt:''})
    changed()
    show('Newsroom',false)
    $('#content .release-edit input')?.focus()
  },'primary')
  row.append(add,button('Preview newsroom',()=>save('preview','')))
  intro.append(row)
  const slugify=t=>t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').slice(0,96).replace(/^-|-$/g,'')
  for(const item of list){
    const box=panel('')
    const edit=make('details','','release-edit')
    const caption=make('summary')
    const name=make('strong'),byline=make('span','','muted')
    caption.append(name,byline)
    const update=()=>{
      name.textContent=item.title||'New press release'
      byline.textContent=[item.source,item.date].filter(Boolean).join('  ·  ')
    }
    update()
    edit.open=!item.title
    edit.append(caption)
    box.append(edit)
    let auto=!item.slug
    const field=(key,label,kind,limit,after=()=>{})=>input(label,item[key],kind,limit,value=>{item[key]=value;update();after(value)})
    const slug=field('slug','Page address after /newsroom/','text',96,()=>{auto=false})
    const title=field('title','Headline','text',150,value=>{
      if(auto){item.slug=slugify(value);slug.querySelector('input').value=item.slug}
    })
    const published=field('date','Original publication date','text',10)
    published.querySelector('input').type='date'
    const link=field('url','Original press release URL','text',1200)
    link.querySelector('input').type='url'
    const body=field('body','Story on the HappyWit website','area',8000)
    body.querySelector('textarea').rows=10
    edit.append(title,published,field('source','Distribution service','text',80),link,slug,
      make('p','Use lowercase letters, numbers and hyphens. Changing this after publication breaks the old link.','muted help'),
      field('summary','Summary for cards and social sharing','area',320),body,
      make('p','Separate paragraphs with a blank line. The story links to the original release.','muted help'))
    picture({key:'image',label:'Cover image URL or uploaded image path',type:'image',limit:1024},edit,item)
    edit.append(field('alt','Image description','text',240))
    const actions=make('div','','row')
    actions.append(button('Preview story',()=>save('preview',item.slug||' ')),button('Remove release',()=>{
      if(!confirm('Remove this release from the draft? Publishing will also remove its public page.'))return
      list.splice(list.indexOf(item),1);changed();show('Newsroom',false)
    },'danger'))
    edit.append(actions)
  }
}
const discoverySections=['SEO','AEO','GEO']
const headings={SEO:'Search and sharing',AEO:'Answers and FAQs',GEO:'AI and business details'}
const intros={
  SEO:'Control how the homepage appears in search and when someone shares a link. The previews below are examples.',
  AEO:'Write answers in the words your customers use. The same answers appear on the website and in FAQ structured data when enabled.',
  GEO:'Give AI search tools consistent public facts about HappyWit. The business profile also uses your logo, services and contact links.'
}
function discoveryHeader(name){
  const tabs=make('div','','search-tabs')
  for(const page of discoverySections){
    const b=button(page,()=>show(page))
    b.setAttribute('aria-pressed',String(page===name))
    tabs.append(b)
  }
  $('#content').append(tabs,make('p',intros[name],'section-help'))
  $('#extras').append(button('Inspect draft',inspectDraft))
  if(name==='GEO'){
    const box=panel('Connected information')
    const row=make('div','','row')
    for(const title of ['Branding','Services','Contact'])row.append(button('Edit '+title.toLowerCase(),()=>show(title)))
    box.append(make('p',[content.email,content.phone].join('  ·  '),'muted'),row)
  }
  if(name==='SEO'){
    const box=panel('')
    box.className+=' sample-grid'
    const listing=make('div'),card=make('div','','share-card')
    listing.append(make('small','Search preview'),make('span','','preview-url'),make('div','','preview-title'),make('div','','preview-desc'))
    const thumb=make('img')
    thumb.alt=''
    card.append(thumb,make('div','','share-title'),make('div','','share-desc'))
    box.append(listing,card)
    refreshPreview()
  }
}
function refreshPreview(){
  if(section!=='SEO'||!$('.preview-title'))return
  $('.preview-url').textContent=content.indexing==='off'?'Indexing is off':content.canonical
  $('.preview-title').textContent=content.title
  $('.preview-desc').textContent=content.desc
  $('.share-title').textContent=content.socialTitle||content.title
  $('.share-desc').textContent=content.socialDesc||content.desc
  const image=$('.share-card img')
  const src=content.socialImage||'/images/hero/home-video-poster.webp'
  if(/^(https:\/\/|\/api\/media\?file=|\/images\/)/.test(src)&&image.getAttribute('src')!==src)image.src=src
}
function discoveryField(f,box){
  const help=f.hint?make('p',f.hint,'muted help'):null
  if(f.type==='image'){
    box.append(make('h3',f.label))
    if(help)box.append(help)
    picture(f,box)
    return
  }
  if(f.type==='switch'){
    const wrap=make('label','','opening-toggle')
    const n=make('input')
    n.type='checkbox';n.checked=content[f.key]==='on'
    n.onchange=()=>{content[f.key]=n.checked?'on':'off';changed()}
    wrap.append(n,make('span',f.label))
    box.append(wrap)
  }else if(f.choices){
    const label=make('label',f.label),select=make('select')
    for(const item of f.choices)select.add(new Option(item,item))
    select.value=content[f.key]
    select.onchange=()=>{content[f.key]=select.value;changed()}
    label.append(select);box.append(label)
  }else{
    const count=make('span','','char-count')
    const meter=['title','desc','socialTitle','socialDesc','answerIntro','orgDescription'].includes(f.key)
    const setCount=()=>{count.textContent=content[f.key].length+' / '+f.limit}
    const row=input(f.label,content[f.key],f.type,f.limit,v=>{
      content[f.key]=f.type==='country'?v.toUpperCase():v
      setCount()
    })
    if(f.type==='date')row.querySelector('input').type='date'
    if(f.type==='seconds')row.querySelector('input').inputMode='numeric'
    if(f.type==='country')row.querySelector('input').style.textTransform='uppercase'
    if(meter){setCount();row.prepend(count)}
    box.append(row)
  }
  if(help)box.append(help)
}
async function inspectDraft(){
  if(busy)return
  busy=true
  try{
    const {files}=await api('inspect',{content})
    const dialog=$('#inspect')
    const select=$('#file-type')
    select.replaceChildren()
    for(const key of Object.keys(files))select.add(new Option(key,key))
    select.onchange=()=>{$('#output').textContent=files[select.value]||'This public file is switched off.';$('#output').scrollTop=0}
    select.value={SEO:'Meta tags',AEO:'Structured data',GEO:'llms.txt'}[section]
    select.onchange()
    dialog.showModal()
  }catch(e){msg(e.message)}finally{busy=false}
}
$('#done').onclick=()=>$('#inspect').close()

function panel(title){
  const box=make('section','','panel')
  if(title)box.append(make('h2',title))
  $('#content').append(box)
  return box
}
function faqEditor(){
  const bar=make('div','','faq-actions')
  bar.append(make('h2','Questions · '+content.faq.length))
  $('#content').append(bar)
  const items=content.faq
  bar.append(button('Add question',()=>{
    if(items.length>=50)return msg('You can publish up to 50 questions.')
    items.unshift({q:'',a:'',topics:'planning'});changed();show('AEO')
    $('.faq-actions + section input')?.focus()
  }))
  items.forEach((item,i)=>{
    const box=panel('Question '+(i+1))
    box.append(input('Question',item.q,'text',250,v=>item.q=v),input('Answer',item.a,'area',2000,v=>item.a=v))
    const label=make('label','Topic'),sel=make('select')
    for(const [id,title] of Object.entries({planning:'Planning',events:'Events & AV',exhibitions:'Exhibitions','planning exhibitions':'Planning and exhibitions','planning events':'Planning and events','events exhibitions':'Events and exhibitions','planning events exhibitions':'All topics'}))sel.add(new Option(title,id))
    if(!Array.from(sel.options).some(o=>o.value===item.topics))sel.add(new Option(item.topics,item.topics))
    sel.value=item.topics;sel.onchange=()=>{item.topics=sel.value;changed()};label.append(sel);box.append(label)
    const row=make('div','','row')
    const move=at=>{items.splice(at,0,items.splice(i,1)[0]);changed();show('AEO',false)}
    if(i)row.append(button('Move up',()=>move(i-1)))
    if(i<items.length-1)row.append(button('Move down',()=>move(i+1)))
    if(items.length>1)row.append(button('Remove',()=>{if(confirm('Remove this question from the draft?')){items.splice(i,1);changed();show('AEO',false)}},'danger'))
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
  $('#sections').value=name;$('#title').textContent=headings[name]||name
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-current',String(b.value===name))
  for(const id of ['content','extras','restore'])$('#'+id).replaceChildren()
  $('#tools').hidden=name==='Enquiries'
  $('#kicker').textContent=name==='Enquiries'?'Private inbox':'Website content'
  status()
  if(name==='Enquiries'){
    $('#extras').append(button('Refresh',()=>show(name)))
    loadInbox()
    return
  }
  if(discoverySections.includes(name)){
    $('#kicker').textContent=name
    discoveryHeader(name)
  }
  let last,box
  const editing=fields.filter(f=>f.section===name)
  if(name==='AEO')editing.sort((a,b)=>Number(a.key==='faqImage')-Number(b.key==='faqImage'))
  for(const f of editing){
    if(f.group!==last){last=f.group;box=panel(last)}
    if(discoverySections.includes(name))discoveryField(f,box)
    else if(f.type==='switch')openingControl(f,box)
    else if(f.type==='image')picture(f,box)
    else box.append(input(f.label,content[f.key],f.type,f.limit,v=>content[f.key]=v))
    if(f.key==='email')box.append(make('p','This changes the public contact link. Form notifications still go to hello@happywitevents.com.','muted'))
  }
  if(name==='Newsroom')newsroomEditor()
  if(name==='AEO')faqEditor()
  const restore=(copy,what)=>{if(confirm('Replace the entire working draft with '+what+'? The public site will stay unchanged until you publish.')){content=structuredClone(copy);changed();show(name)}}
  if(state.previous)$('#restore').append(button('Load previous version',()=>restore(state.previous,'the previous published version')))
  $('#restore').append(button('Reload live content',()=>restore(state.live,'the current live version')))
}
async function save(action,release=null){
  if(busy||action==='publish'&&!confirm('Publish the entire draft to happywitevents.com?'))return
  if(action==='publish'&&content.indexing==='off'&&state.live.indexing!=='off'&&!confirm('Search indexing is off. Publishing will request removal of the homepage from search results. Continue?'))return
  busy=true
  $('#workspace').inert=true
  try{
    const result=await api(action,{content,version:state.version,release})
    if(action==='preview'){
      if(!result.html)throw Error('Enter the headline and page address before previewing.')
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
