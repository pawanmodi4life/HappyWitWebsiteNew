const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => Array.from(scope.querySelectorAll(s));
const toggle = $('.toggle');
const nav = $('nav');
function menu(open) {
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'Close menu':'Open menu');
  nav.classList.toggle('open',open);
}
toggle.addEventListener('click',()=> menu(!nav.classList.contains('open')));
document.addEventListener('click',e=>{if(!toggle.contains(e.target)) menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && nav.classList.contains('open')){menu(false); toggle.focus()}});
document.addEventListener('focusin', e=>{if(!e.target.closest('header')) menu(false)});
const links = $$('nav a');
const sections = $$('main > section');
let lastId;
function updateNav(){
  const active = scrollY + innerHeight >= document.documentElement.scrollHeight - 3 ? "contact" : sections.filter(s=>s.getBoundingClientRect().top <= innerHeight*.32).pop()?.id || 'home';
  if (lastId===active) return;
  lastId=active;
  links.forEach(link=>link.hash==='#'+active ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'));
}
addEventListener('scroll',updateNav,{passive:true});
addEventListener('resize',updateNav);
updateNav();

const form=$('#brief');
const fields=form.elements;
const statusText=$('.status');
$$('[data-service]').forEach(a=>a.onclick=()=>{fields.service.value=a.dataset.service});
function brief(){
  return 'Hello HappyWit,\n\nI’m interested in '+fields.service.value+'.\n\n'+fields.message.value.trim()+'\n\n'+fields.fullname.value.trim()+'\n'+fields.email.value.trim();
}
function validate(){
  for(const field of [fields.fullname,fields.message]){
    field.setCustomValidity(field.value.trim()?'':'Please complete this field.');
  }
  return form.reportValidity();
}
const sendButton=$('button[type=submit]',form);
const readyText=statusText.textContent;
function setStatus(message,state='ready'){
  statusText.dataset.state=state;
  statusText.textContent=message;
  if(state==='error'){
    const emailLink=document.createElement('a');
    emailLink.textContent='Open your email app with this brief';
    emailLink.href='mailto:hello@happywitevents.com?subject=HappyWit%20project%20enquiry&body='+encodeURIComponent(brief());
    statusText.append(' ',emailLink);
  }
}
form.addEventListener('input',e=>{
  e.target.setCustomValidity('');
  setStatus(readyText);
});
form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(sendButton.disabled || !validate() || fields._honey.value)return;
  const data=Object.fromEntries(new FormData(form));
  data.name=data.fullname.trim();
  delete data.fullname;
  data.message=data.message.trim();
  data.email=data.email.trim();
  const controls=$$('input,textarea,select,button',form);
  controls.forEach(control=>control.disabled=true);
  sendButton.textContent='Sending…';
  form.setAttribute('aria-busy','true');
  setStatus('Sending your brief to HappyWit…');
  const controller=new AbortController();
  let timer=setTimeout(()=>controller.abort(),13000);
  let saved=false;
  try{
    const response=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal});
    saved=response.ok && (await response.json()).saved===true;
  }catch{}finally{clearTimeout(timer)}
  if(saved){
    form.reset();
    setStatus('Thank you! Your brief is in HappyWit’s private inbox.','success');
    controls.forEach(control=>control.disabled=false);
    form.removeAttribute('aria-busy');
    sendButton.textContent='Send brief';
  }
  const emailTimer=new AbortController();
  timer=setTimeout(()=>emailTimer.abort(),20000);
  try{
    const response=await fetch(form.action.replace('formsubmit.co/','formsubmit.co/ajax/'),{
      method:'POST',
      headers:{Accept:'application/json','Content-Type':'application/json'},
      body:JSON.stringify(data),
      signal:emailTimer.signal
    });
    if(saved)return;
    const result=await response.json();
    if(/activat|confirm your email/i.test(result.message || '')){
      setStatus('Email delivery is awaiting activation. You can email us directly or chat on WhatsApp.','error');
    }else if(response.ok && (result.success===true || result.success==='true')){
      form.reset();
      setStatus('Thanks! Your brief was submitted. HappyWit will reply to your work email.','success');
    }else{
      throw new Error('Submission unconfirmed');
    }
  }catch{
    if(!saved)setStatus('We couldn’t confirm delivery. Your brief is still here. You can email it directly or chat on WhatsApp.','error');
  }finally{
    clearTimeout(timer);
    if(saved)return;
    controls.forEach(control=>control.disabled=false);
    form.removeAttribute('aria-busy');
    sendButton.textContent='Send brief';
  }
});
$('.copy-btn').onclick=async ()=>{
  if(!validate())return;
  try{
    await navigator.clipboard.writeText(brief());
    setStatus('Brief copied. Paste it into an email or WhatsApp chat.');
  }catch{
    const fallback=document.createElement('textarea');
    fallback.value=brief();fallback.readOnly=true;
    fallback.setAttribute('aria-label','Copy your completed brief');
    statusText.replaceChildren('Select and copy this brief to email hello@happywitevents.com.',fallback);
    fallback.focus();fallback.select();
  }
};

const profile = $('#profile');
const portraits = $$('.portrait img.hosted');
function handlePortrait(img){
  const reveal=()=>{if(img.naturalWidth)img.classList.add('loaded')};
  img.addEventListener('load',reveal);
  if(img.complete)reveal();
}
portraits.forEach(handlePortrait);
$$('.profile-link').forEach(button=>button.addEventListener('click',()=>{
  const person=button.closest('.person');
  const photo=$('.portrait',person).cloneNode(true);
  $('img',photo).loading='eager';
  if($('.hosted',photo)) handlePortrait($('.hosted',photo));
  $('.profile-image',profile).replaceChildren(photo);
  $('#person-name',profile).textContent=$('.leader-text h3',person).textContent;
  $('.role',profile).textContent=$('.caption strong',person).textContent;
  $('.description',profile).textContent=$('.bio p',person).textContent;
  $('.all-skills',profile).replaceChildren($('.skills',person).cloneNode(true));
  profile.showModal();
  profile.scrollTop=0;
}));
$('.dismiss',profile).onclick=()=>profile.close();
profile.addEventListener('click',event=>{if(event.target===profile)profile.close()});

const track = $('#leader-slides');
const cards = $$('.person',track);
const leaderNames = cards.map(card=>$('.leader-text h3',card).textContent);
const dots = $('.positions');
const announcement = $('.leader-nav .sr-only');
const solo = matchMedia('(max-width:835px)');
let position = 0;
let pageCount;
function stride(){
  return cards[1].offsetLeft-cards[0].offsetLeft;
}
function labelAt(i){
  return leaderNames.slice(i,i+(solo.matches?1:2)).join(' and ');
}
function updatePosition(i){
  position = Math.min(pageCount-1,Math.max(i,0));
  Array.from(dots.children).forEach((dot,j)=>{
    if(j===position) dot.setAttribute('aria-current','true');
    else dot.removeAttribute('aria-current');
  });
  announcement.textContent = labelAt(position);
}
function showLeaders(i,instant=false){
  const dest=(i+pageCount)%pageCount;
  track.scrollTo({left:dest*stride(),behavior:instant?'instant':'auto'});
  updatePosition(dest);
}
function buildPager(){
  pageCount = cards.length-(solo.matches?0:1);
  dots.replaceChildren();
  for(let i=0;i<pageCount;i++){
    const dot=document.createElement('button');
    dot.type='button';
    dot.setAttribute('aria-label','Show '+labelAt(i));
    dot.setAttribute('aria-controls',track.id);
    dot.onclick=()=>showLeaders(i);
    dots.appendChild(dot);
  }
  showLeaders(Math.min(position,pageCount-1),true);
}
buildPager();
solo.addEventListener('change',buildPager);
$('.back-leader').onclick=()=>showLeaders(position-1);
$('.next-leader').onclick=()=>showLeaders(position+1);
track.addEventListener('keydown',event=>{
  const keys={ArrowLeft:position-1,ArrowRight:position+1,Home:0,End:pageCount-1};
  if(!Object.hasOwn(keys,event.key))return;
  event.preventDefault();
  if(event.target!==track)track.focus({preventScroll:true});
  showLeaders(keys[event.key]);
});
let settling;
track.addEventListener('scroll',()=>{
  clearTimeout(settling);
  settling=setTimeout(()=>updatePosition(Math.round(track.scrollLeft/stride())),130);
},{passive:true});

const film = $('#film');
const video = $('video',film);
const filmError = $('.film-error',film);
$$('.film-button').forEach(trigger=>trigger.addEventListener('click',()=>{
  film.showModal();
  filmError.hidden = true;
  if(video.dataset.youtube){
    const player=document.createElement('iframe');
    player.src='https://www.youtube-nocookie.com/embed/'+video.dataset.youtube+'?autoplay=1';
    player.title='HappyWit brand film';
    player.allow='autoplay; fullscreen; picture-in-picture';
    video.after(player);
    return;
  }
  if(video.error) video.load();
  video.play().catch(err=>{
    if(film.open && err.name!=='AbortError' && err.name!=='NotAllowedError') filmError.hidden=false;
  });
}));
video.addEventListener('error',()=>filmError.hidden=false);
$('.film-head button').onclick=()=>film.close();
film.addEventListener('click',e=>{if(e.target===film)film.close()});
film.addEventListener('close',()=>{
  $('iframe',film)?.remove();
  video.pause();
  if(video.readyState) video.currentTime=0;
});
const topicButtons = $$('.filters button');
const questions = $$('.questions details');
$('.filters').hidden=false;
topicButtons.forEach(button=>button.addEventListener('click',()=>{
  const topic=button.dataset.filter;
  topicButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  questions.forEach(item=>{
    item.open=false;
    item.hidden=topic!=='all' && !item.dataset.topics.split(' ').includes(topic);
  });
  const first=questions.find(item=>!item.hidden);
  if(first)first.open=true;
}));

// Reveal once as a section arrives. The underlying content stays visible without JS.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
if('IntersectionObserver' in window && Element.prototype.animate){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target;
      reveal.unobserve(el);
      if(motionPreference.matches)continue;
      const delay=entry.boundingClientRect.left>innerWidth*.5 ? 100 : 0;
      el.animate(
        [{opacity:.2,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:600,delay,fill:'backwards',easing:'cubic-bezier(.2,.7,.24,1)'}
      );
      if(el.matches('.numbers')){
        const counters=$$('strong',el).map(element=>[element.firstChild,Number(element.firstChild.data)]);
        const start=performance.now();
        const tick=time=>{
          const progress=motionPreference.matches?1:Math.max(0,Math.min(1,(time-start)/950));
          for(const [node,total] of counters)node.data=String(Math.round(total*(1-(1-progress)**3)));
          if(progress<1)requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }
  },{threshold:.08});
  $$('.numbers,.offers article,.studio,#about h2,#process>div,#team h2,.faq-intro h2,#contact .split>div,#brief').forEach(el=>reveal.observe(el));
}

// Fall back to the deck wordmark if a remote replacement is unavailable.
for(const mark of document.querySelectorAll('.site-wordmark')){
  const restore=()=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 950 291')
    const use=document.createElementNS(svg.namespaceURI,'use')
    use.setAttribute('href','#logo')
    svg.append(use)
    mark.closest('.brand-opening')?.classList.replace('replacement','original')
    mark.replaceWith(svg)
  }
  mark.addEventListener('error',restore,{once:true})
  if(mark.complete&&!mark.naturalWidth)restore()
}
