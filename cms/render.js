import {releases,pressCovers,validateNews,newsPage,spotlight} from './newsroom.js'
import {populate} from './search-copy.js'
import {settings,updateGraph,publicImage,poster} from './discovery.js'
import {readFileSync} from 'node:fs'
const source=readFileSync(process.cwd()+'/cms/template.html','utf8')
const {fields,faq,schema}=JSON.parse(readFileSync(process.cwd()+'/cms/content.json','utf8'))
for(const f of fields){
  if(f.section==='Search & sharing'){f.section='SEO';f.group='Search listing'}
  if(f.section==='FAQs'){f.section='AEO';f.group='FAQ artwork'}
}
fields.push(...settings)
export {fields}
const original={news:releases,...Object.fromEntries(fields.map(f=>[f.key,f.value])),faq}
export const initial=populate(original,original)
const defaults=Object.fromEntries(settings.map(f=>[f.key,initial[f.key]]))
export const withDefaults=data=>({ ...defaults,siteLogo:'',opening:'on',...populate(data,original),news:pressCovers(data.news===undefined?releases:data.news) })
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const valid=(yes,label)=>{if(!yes)throw Object.assign(new Error('Please check '+label+'.'),{http:400})}
function youtube(v){
  const u=new URL(v)
  const id=u.hostname==='youtu.be'?u.pathname.slice(1):/^(www\.|m\.)?youtube\.com$/.test(u.hostname)?u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]:''
  return /^[\w-]{11}$/.test(id||'')?id:''
}
export function validate(data){
  valid(data && typeof data==='object','your content')
  data=withDefaults(data)
  const result={searchEdition:1}
  for(const {key,type,limit,label,section,optional,choices} of fields){
    const v=data[key]??(type==='image'||type==='switch'?initial[key]:undefined),hint=section+' / '+label
    valid(typeof v==='string'&&(optional||type==='image'||v.trim())&&v.length<=limit,hint)
    if(optional&&!v.trim()){result[key]='';continue}
    if(choices)valid(choices.includes(v),hint)
    if(type==='country')valid(/^[A-Z]{2}$/.test(v),hint)
    if(type==='token')valid(/^[A-Za-z0-9._=-]+$/.test(v),hint)
    if(type==='seconds')valid(/^[1-9]\d{0,5}$/.test(v),hint)
    if(type==='date')valid(/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v),hint)
    if(key==='profiles')for(const link of v.split(/\r?\n/).map(s=>s.trim()).filter(Boolean))
      valid(/^https:\/\//i.test(link)&&URL.canParse(link)&&!new URL(link).username&&!new URL(link).password,hint)
    if(type==='switch')valid(['on','off'].includes(v),hint)
    if(type==='email')valid(/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(v),hint)
    if(type==='phone')valid(/^\+?[0-9 ()-]+$/.test(v)&&/^\d{8,15}$/.test(v.replace(/\D/g,'')),hint)
    if(type==='number')valid(/^\d+$/.test(v),hint)
    if(type==='url'||type==='film'||(type==='image'&&v&&!/^\/api\/media\?file=[a-f0-9]{40}\.(png|jpeg|webp)$/.test(v))){
      valid(URL.canParse(v)&&new URL(v).protocol==='https:'&&!new URL(v).username&&!new URL(v).password,hint+' (use HTTPS)')
      if(type==='film')valid(youtube(v)||/\.mp4$/i.test(new URL(v).pathname),'a YouTube or MP4 URL')
    }
    result[key]=v.trim()
  }
  valid(Array.isArray(data.faq)&&data.faq.length>=1&&data.faq.length<=50,'the FAQ count')
  result.faq=data.faq.map(({q,a,topics},i)=>{
    valid(typeof q==='string'&&q.trim()&&q.length<=250&&typeof a==='string'&&a.trim()&&a.length<=2000&&typeof topics==='string'&&/^(planning|events|exhibitions)( (planning|events|exhibitions)){0,2}$/.test(topics),'FAQ '+(i+1))
    return {q:q.trim(),a:a.trim(),topics}
  })
  result.news=validateNews(data.news)
  return result
}
export function render(data,slug=null){
  const v=validate(data)
  const graph=structuredClone(schema)
  const nodes=graph['@graph']
  const dial='+'+v.phone.replace(/\D/g,'')
  const yt=youtube(v.film)
  const org=nodes.find(n=>n['@type']==='Organization')
  Object.assign(org,{telephone:dial,email:v.email,sameAs:[v.li,v.ig]})
  if(v.siteLogo)org.logo=new URL(v.siteLogo,'https://www.happywitevents.com/').href
  nodes.find(n=>n['@type']==='WebPage').name=v.title
  nodes.filter(n=>n['@type']==='Service').forEach((n,i)=>{
    const key='service'+i
    n.name=n.serviceType=v[key+'Name']
    n.description=v[key+'Desc']
  })
  const film=nodes.find(n=>n['@type']==='VideoObject')
  film.name=v.filmName
  if(v.film!==initial.film){
    delete film.duration;delete film.uploadDate;delete film.contentUrl;delete film.thumbnailUrl
    film.description=v.filmName
    if(yt){film.embedUrl='https://www.youtube-nocookie.com/embed/'+yt;film.thumbnailUrl='https://i.ytimg.com/vi/'+yt+'/hqdefault.jpg'}
    else film.contentUrl=v.film
  }
  nodes.find(n=>n['@type']==='FAQPage').mainEntity=v.faq.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))
  updateGraph(graph,v,film,v.film!==initial.film)
  const html=Object.fromEntries(fields.map(f=>[f.key,escape(v[f.key])]))
  for(const f of fields.filter(f=>f.type==='lines'))html[f.key]=html[f.key].split('\n').filter(x=>x.trim()).map(x=>'<li>'+x+'</li>').join('')
  html.socialTitle=html.socialTitle||html.title
  html.socialDesc=html.socialDesc||html.desc
  html.shareURL=escape(publicImage(v.socialImage||poster,v))
  html.socialAlt=html.socialAlt||(v.socialImage?html.socialTitle:'A glowing pencil draws the opening line of HappyWit’s brand film')
  html.videoThumb=html.videoPoster||'/images/hero/home-video-poster.webp'
  html.robots=[v.indexing==='on'?'index':'noindex',v.following==='on'?'follow':'nofollow','max-image-preview:'+v.imagePreview,v.snippets==='on'?'max-video-preview:-1, max-snippet:-1':'nosnippet'].join(', ')
  html.verifyTags=[['google-site-verification',html.googleVerify],['msvalidate.01',html.bingVerify]].map(([name,value])=>value?'<meta name="'+name+'" content="'+value+'">':'').join('\n')
  html.questionsHeading=v.questionsTitle===initial.questionsTitle?'Frequently asked <em>questions.</em>':html.questionsTitle
  html.introduction=v.answerIntro?'<p style="margin:0 0 1.4em;line-height:1.6;color:#3a4860">'+html.answerIntro+'</p>':''
  for(let i=0;i<3;i++)html['service'+i+'Alt']||=html['service'+i+'Name']
  html.brandMark=v.siteLogo
    ?'<img class="site-wordmark" alt="HappyWit" fetchpriority="high" src="'+html.siteLogo+'">'
    :'<svg viewBox="0 0 950 291" aria-hidden="true"><use href="#logo"/></svg>'
  html.logoMode=v.siteLogo?'replacement':'original'
  html.dial=dial
  html.whatsapp=v.wa.replace(/\D/g,'')
  html.promise=v.promise===initial.promise?'Powered by <strong>Human Creativity.</strong><br>Enhanced by <strong>AI.</strong> Driven by <strong>Emotion.</strong>':html.promise.replaceAll('\n','<br>')
  if(v.aboutTitle===initial.aboutTitle)html.aboutTitle='It starts with <em>people.</em>'
  html.questions=v.faq.map((f,i)=>'<details name="common-questions" data-topics="'+f.topics+'"'+(i?'':' open')+'><summary>'+escape(f.q)+'<span class="faq-plus" aria-hidden="true"></span></summary><p>'+escape(f.a)+'</p></details>').join('\n')
  html.schema=JSON.stringify(graph).replaceAll('<','\\u003c')
  html.newsNav=v.news.length?'<a href="#newsroom">Newsroom</a>':''
  html.spotlight=slug===null?spotlight(v):''
  if(slug!==null){
    const content=newsPage(v,slug,org,nodes.find(n=>n['@type']==='WebSite'),html)
    if(content===null)return null
    html.newsNav='<a href="/newsroom" aria-current="page">Newsroom</a>'
    html.newsContent=content
    return source
      .replace(/<!-- opening -->[\s\S]*?<!-- end opening -->/,'')
      .replace('<script defer src="/studio/app.js?v=3"></script>','')
      .replace('<body>','<body class="news-page">')
      .replace(/<main id="main">[\s\S]*?<\/main>/,'<main id="main">{{newsContent}}</main>')
      .replace(/<dialog id="profile"[\s\S]*/,'</body></html>')
      .replace(' aria-current="location"','')
      .replace(/href="#(home|services|about|process|team|questions|contact)"/g,'href="/#$1"')
      .replace('property="og:type" content="website"',slug?'property="og:type" content="article"':'property="og:type" content="website"')
      .replace(/\{\{(\w+)\}\}/g,(_,key)=>html[key])
  }
  let page=source.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g,(_,key,original)=>{
    if(!v[key])return original
    const cls=key==='heroImage'?'stage':key.startsWith('service')?'scene':key.endsWith('Card')?'leader-art':key.endsWith('Photo')?'':'cms-image'
    const alt=key.startsWith('lead')?html[key.slice(0,5)+'Name']:html[key.replace(/Image$/,'Alt')]||''
    html[key+'Tag']='<img class="'+cls+'" src="'+html[key]+'" alt="'+alt+'" '+(key==='heroImage'?'':'loading="lazy"')+'>'
    return '{{'+key+'Tag}}'
  })
  if(v.opening==='off')page=page.replace(/<!-- opening -->[\s\S]*?<!-- end opening -->/,'')
  if(yt)page=page.replace('<video controls','<video data-youtube="'+yt+'" controls').replace('src="{{film}}"','')
  return page.replace(/\{\{(\w+)\}\}/g,(_,key)=>html[key])
}
