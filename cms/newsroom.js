export const releases=[
  {
    slug:'event-support-for-brands-and-agencies',
    date:'2026-11-24',source:'EIN Presswire',
    url:'https://www.einpresswire.com/article/958599036/happywit-announces-integrated-event-experience-support-for-brands-and-agencies',
    title:'From the first brief to the live show',
    summary:'HappyWit brings event design, production and show calling together for brands and agency partners.',
    image:'https://www.happywitevents.com/studio/press/live-show.webp',
    alt:'A show caller presses a cue button as a stage blueprint becomes a lit stage with an orange star.',
    body:`A product launch can look convincing in a presentation and still leave the production team with a difficult question. When the product appears, will everyone in the room be able to see it?

That is the kind of decision HappyWit wants to bring forward. In its November announcement, the New Delhi studio outlined how it works with brand teams and event agencies to plan the space, the screen content and the live show together.

For a launch, that might mean checking the presenter’s position against the camera shot before finalising the stage. At an exhibition, it could mean walking through a stand design to see whether people watching a demo will block the next visitor’s route.

HappyWit’s team connects that early planning with 3D visualisation, presentations, films and the sequence of cues that the crew will follow on the day.`
  },
  {
    slug:'human-creativity-ai-and-emotion',
    date:'2026-10-15',source:'IssueWire',
    url:'https://www.issuewire.com/meet-happywit-bringing-human-creativity-ai-and-emotion-to-brand-experiences-1879079070488629',
    title:'Where human creativity, AI and emotion meet',
    summary:'HappyWit introduces its creative process and how it measures what guests take away from an event.',
    image:'https://www.happywitevents.com/studio/press/creative-ai.webp',
    alt:'A designer with a pencil and a small robot create a glowing orange heart together.',
    body:`What should someone remember the morning after an event? For a product team, it might be the one feature a visitor can now explain to a colleague. For an employee, it might be the moment their contribution was recognised.

HappyWit’s October introduction describes how that question guides the New Delhi studio’s creative work. Led on the creative side by Pawan Modi, the team starts with the people in the room and the reason they are there. AI helps the team explore visual directions and compare layouts before the designers and producers choose what to build.

The HappyWit Intelligence Framework follows five steps. The team discovers what the audience needs, designs the guest journey, invites participation, extends the conversation through content and measures the response.

The studio calls the last part Return on Experiences (ROX). A product demonstration, for example, can be evaluated through what visitors recall and which conversations continue after the exhibition.`
  }
]
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
// Replace only the two original, reused site illustrations in older CMS records.
const originalArt=['https://www.happywitevents.com/api/media?file=04713399a17e02edc5cb0622a6bafb28e0d47c96.png','https://www.happywitevents.com/api/media?file=a4752bd902b236f858478aac478c59cb3035b942.png']
export function pressCovers(items){
  if(!Array.isArray(items))return items
  return items.map(item=>{
    const i=originalArt.indexOf(item?.image)
    if(i<0||releases[i].slug!==item.slug)return item
    return {...item,image:releases[i].image,alt:releases[i].alt}
  })
}
export function validateNews(items){
  const seen=new Set()
  const check=(ok,label)=>{if(!ok)throw Object.assign(new Error('Please check Newsroom / '+label+'.'),{http:400})}
  check(Array.isArray(items)&&items.length<=40,'release count')
  return items.map((item,i)=>{
    const label='Release '+(i+1)+' / '
    const r={}
    for(const [key,max] of Object.entries({slug:96,date:10,title:150,source:80,url:1200,summary:320,body:8000,image:1024,alt:240})){
      const val=item?.[key]
      check(typeof val==='string'&&val.length<=max&&(val.trim()||key==='image'||key==='alt'),label+key)
      r[key]=val.trim()
    }
    check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug)&&!seen.has(r.slug),label+'unique URL slug')
    seen.add(r.slug)
    check(/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(Date.parse(r.date))&&new Date(r.date).toISOString().startsWith(r.date),label+'publication date')
    const https=s=>/^https:\/\//i.test(s)&&URL.canParse(s)&&!new URL(s).username&&!new URL(s).password&&!/\s/.test(s)
    check(https(r.url),label+'original HTTPS link')
    check(!r.image||https(r.image)||/^\/api\/media\?file=[a-f0-9]{40}\.(png|jpeg|webp)$/.test(r.image),label+'image')
    return r
  })
}
export const latest=v=>[...v.news].sort((a,b)=>b.date.localeCompare(a.date))
const art=(v,r)=>new URL(r.image||v.socialImage||'/studio/assets/cred-01.webp',v.canonical).href
const when=r=>new Date(r.date+'T00:00:00Z').toLocaleDateString('en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})
const stamp=r=>`<div class="news-meta"><span>${esc(r.source)}</span><time datetime="${r.date}">${when(r)}</time></div>`
const picture=(v,r,lazy=true)=>{
  const cover=releases.some(item=>item.image===r.image)
  const src=cover?new URL(r.image).pathname:r.image||art(v,r)
  return `<div class="news-art${cover?' news-cover':''}"><img src="${esc(src)}" alt="${esc(r.alt||r.title)}" ${lazy?'loading="lazy"':''}></div>`
}
const original=r=>`<a class="source-link" data-press="original" data-release="${r.slug}" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" aria-label="Read original press release on ${esc(r.source)} (opens in a new tab)">Read press release <span aria-hidden="true">↗</span></a>`
function card(v,r,level){
  const href='/newsroom/'+r.slug
  return `<article class="press-card">
  ${picture(v,r)}
  <div class="news-copy">${stamp(r)}
  <h${level}><a class="news-headline" data-press="summary" data-release="${r.slug}" href="${href}">${esc(r.title)}</a></h${level}>
  <p>${esc(r.summary)}</p>
  <div class="news-links"><a href="${href}" data-press="summary" data-release="${r.slug}" aria-label="Read story about ${esc(r.title)}">Read story <span aria-hidden="true">→</span></a>${original(r)}</div>
  </div></article>`
}
export function spotlight(v){
  if(!v.news.length)return ''
  return `<section id="newsroom" aria-labelledby="news-title">
  <div class="wrap news-space"><div class="news-heading">
  <div><p class="eyebrow">Press releases</p><h2 id="news-title">HappyWit in the <em>spotlight.</em></h2></div>
  <a class="news-all" href="/newsroom" data-press="newsroom">View newsroom <span aria-hidden="true">→</span></a></div>
  <div class="news-track" id="news-track" tabindex="0" role="region" aria-label="HappyWit press releases">${latest(v).map(r=>card(v,r,3)).join('')}</div>
  <div class="news-controls" hidden><button type="button" aria-label="Previous release" aria-controls="news-track">←</button><span aria-live="polite"></span><button type="button" aria-label="Next release" aria-controls="news-track">→</button></div>
  </div></section>`
}
const indexDesc='Press releases from HappyWit Events about corporate events, exhibition design, creative AV and the people behind the studio.'
export function newsPage(v,slug,org,site,html){
  const list=latest(v),r=list.find(row=>row.slug===slug)
  if(slug&&!r)return null
  const base=v.canonical+'newsroom'
  const url=base+(r?'/'+r.slug:'')
  const title=r?r.title:'Newsroom'
  const pageTitle=title+' | '+v.orgName
  const desc=r?r.summary:indexDesc
  const image=r?art(v,r):list.length?art(v,list[0]):new URL(v.socialImage||'/studio/assets/cred-01.webp',v.canonical).href
  const graph=[org,site]
  const parent={'@id':site['@id']},author={'@id':org['@id']}
  const common={url,name:title,description:desc,inLanguage:'en-IN',isPartOf:parent,publisher:author,image}
  graph.push(r?{...common,'@type':'Article','@id':url+'#article',headline:title,author,datePublished:r.date,articleBody:r.body,mainEntityOfPage:url,citation:r.url,about:author}
    :{...common,'@type':'CollectionPage','@id':base+'#page',mainEntity:{'@type':'ItemList',itemListElement:list.map((item,i)=>({'@type':'ListItem',position:i+1,name:item.title,url:base+'/'+item.slug}))}})
  const crumbs=[['Home',v.canonical],['Newsroom',base]]
  if(r)crumbs.push([title,url])
  graph.push({'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))})
  Object.assign(html,{title:esc(pageTitle),socialTitle:esc(pageTitle),desc:esc(desc),socialDesc:esc(desc),canonical:esc(url),shareURL:esc(image),socialAlt:esc((r||list[0])?.alt||v.socialAlt||title),schema:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')})
  if(!r)return `<div class="wrap news-space news-index"><p class="eyebrow">HappyWit Events</p><h1>News<em>room.</em></h1><p class="news-deck">Press releases and announcements from our studio.</p><div class="news-grid">${list.map(item=>card(v,item,2)).join('')||'<p>There are no press releases at the moment.</p>'}</div></div>`
  const next=list[(list.indexOf(r)+1)%list.length]
  return `<article class="wrap news-story">
    <a class="news-back" href="/newsroom">← All press releases</a>
    <div class="news-hero"><div><p class="eyebrow">Press release</p>
    <h1>${esc(title)}</h1><p class="news-deck">${esc(desc)}</p>${stamp(r)}</div>${picture(v,r,false)}</div>
    <div class="news-body">${r.body.split(/\n\s*\n/).map(p=>'<p>'+esc(p)+'</p>').join('')}
    <div class="news-credit"><p>Originally distributed through ${esc(r.source)} on ${when(r)}.</p>${original(r)}</div>
    ${next!==r?`<div class="news-next"><p class="eyebrow">More from HappyWit</p><a data-press="summary" data-release="${next.slug}" href="/newsroom/${next.slug}">${esc(next.title)} →</a></div>`:''}</div></article>`
}
