import {readFileSync} from 'node:fs'
const source=readFileSync(process.cwd()+'/cms/template.html','utf8')
const {fields,faq,schema}=JSON.parse(readFileSync(process.cwd()+'/cms/content.json','utf8'))
export {fields}
export const initial={...Object.fromEntries(fields.map(f=>[f.key,f.value])),faq}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const valid=(yes,label)=>{if(!yes)throw Object.assign(new Error('Please check '+label+'.'),{http:400})}
function youtube(v){
  const u=new URL(v)
  const id=u.hostname==='youtu.be'?u.pathname.slice(1):/^(www\.|m\.)?youtube\.com$/.test(u.hostname)?u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]:''
  return /^[\w-]{11}$/.test(id||'')?id:''
}
export function validate(data){
  valid(data && typeof data==='object','your content')
  const result={}
  for(const {key,type,limit,label,section} of fields){
    const v=data[key]??(type==='image'||type==='switch'?initial[key]:undefined),hint=section+' / '+label
    valid(typeof v==='string'&&(type==='image'||v.trim())&&v.length<=limit,hint)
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
  return result
}
export function render(data){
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
  const html=Object.fromEntries(fields.map(f=>[f.key,escape(v[f.key])]))
  for(const f of fields.filter(f=>f.type==='lines'))html[f.key]=html[f.key].split('\n').filter(x=>x.trim()).map(x=>'<li>'+x+'</li>').join('')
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
  let page=source.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g,(_,key,original)=>{
    if(!v[key])return original
    const cls=key==='heroImage'?'stage':key.startsWith('service')?'scene':key.endsWith('Card')?'leader-art':key.endsWith('Photo')?'':'cms-image'
    const alt=key.startsWith('lead')?html[key.slice(0,5)+'Name']:key.startsWith('service')?html[key.slice(0,8)+'Name']:''
    html[key+'Tag']='<img class="'+cls+'" src="'+html[key]+'" alt="'+alt+'" '+(key==='heroImage'?'':'loading="lazy"')+'>'
    return '{{'+key+'Tag}}'
  })
  if(v.opening==='off')page=page.replace(/<!-- opening -->[\s\S]*?<!-- end opening -->/,'')
  if(yt)page=page.replace('<video controls','<video data-youtube="'+yt+'" controls').replace('src="{{film}}"','')
  return page.replace(/\{\{(\w+)\}\}/g,(_,key)=>html[key])
}
