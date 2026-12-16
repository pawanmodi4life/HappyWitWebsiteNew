import {latest} from './newsroom.js'
export const home='https://www.happywitevents.com/'
export const poster=home+'images/hero/home-video-poster.webp'
export const settings=[]
let section,group
function field(key,label,value='',type='text',limit=180,hint='',choices){
  settings.push({section,group,key,label,value,type,limit,hint,choices,optional:value===''})
}
function toggle(key,label,hint){field(key,label,'on','switch',3,hint)}

section='SEO'
group='Search listing'
field('canonical','Canonical homepage',home,'select',100,'Use the preferred public address for the homepage, sitemap and structured data.',[home,'https://happywitevents.com/'])
field('topics','Main topics','','text',450,'Separate topics with commas. These describe the page in structured data.')
group='Social sharing'
field('socialTitle','Share title','','text',120,'Leave blank to use the search title.')
field('socialDesc','Share description','','area',350,'Leave blank to use the search description.')
field('socialImage','Share image','','image',1024,'For LinkedIn, WhatsApp and X. A wide image works best. The film poster is the default.')
field('socialAlt','Description of the share image','','text',220)
group='Indexing and previews'
toggle('indexing','Allow search indexing','Turning this off adds noindex to the homepage and removes it from the sitemap.')
toggle('following','Allow search engines to follow links','Applies to links on the homepage.')
toggle('snippets','Allow text and video previews','Turn off to request no snippets in search results.')
field('imagePreview','Image preview size','large','select',10,'',['large','standard','none'])
group='Search console verification'
field('googleVerify','Google Search Console token','','token',250,'Enter only the verification code from your own account. Leave blank if you verify using DNS.')
field('bingVerify','Bing Webmaster Tools token','','token',250,'Only the code, without the HTML tag.')
group='Image descriptions'
field('heroAlt','Homepage illustration','A miniature HappyWit event with a live speaker, product showcase, networking guests and a production crew.')
field('studioAlt','Studio illustration','HappyWit designer with a stage and an exhibition stand')
for(let i=0;i<3;i++)field('service'+i+'Alt',['Events','Creative and AV','Exhibition'][i]+' image','','text',220,'Leave blank to use the service name.')
field('faqAlt','FAQ illustration','','text',220,'Leave blank for a decorative image.')
group='Brand film'
field('videoDesc','Film description','','area',500,'Leave blank to use the original film description or the new film title.')
field('videoPoster','Thumbnail image','','image',1024,'Used for the video preview and video structured data.')
field('videoDate','Date published','','date',10,'Set the actual date if you replace the film.')
field('videoSeconds','Length in seconds','','seconds',6,'For a replacement film, enter its duration in whole seconds.')
section='AEO'
group='Questions and answers'
field('questionsTitle','FAQ heading','Frequently asked questions.','text',95)
field('answerIntro','Short answer above the FAQs','','area',450,'Optional. Give visitors a direct answer in one or two sentences.')
toggle('faqMarkup','Publish FAQ structured data','Uses the questions and answers below, in the same order as the website.')
section='GEO'
group='Business identity'
field('orgName','Public business name','HappyWit Events')
field('shortName','Alternate name','HappyWit')
field('orgDescription','Business summary','A New Delhi Experience Intelligence Studio for corporate events, exhibitions, creative and AV, combining human creativity, AI and emotion.','area',650,'Use factual language. This summary is public.')
field('expertise','Areas of expertise','','text',550,'Separate specialties with commas.')
field('profiles','Additional official profile URLs','','area',1500,'One HTTPS address per line. Instagram and LinkedIn already come from Contact.')
group='Location and reach'
field('city','City','New Delhi')
field('region','State or region')
field('country','Country code','IN','country',2,'Use a two-letter code.')
field('areas','Areas served','','text',600,'Separate cities, regions or countries with commas. Applies to the business and all three services.')
group='AI discovery'
toggle('aiSummary','Publish llms.txt','An optional public text summary of the business, services and FAQs. It never includes drafts or private enquiries.')
toggle('aiSearch','Allow OpenAI search crawling','Controls OAI-SearchBot in robots.txt.')
toggle('aiTraining','Allow OpenAI training crawler','Controls GPTBot separately from search.')
const blank=s=>s.split(',').map(t=>t.trim()).filter(Boolean)
export const profiles=v=>[...new Set([v.li,v.ig,...v.profiles.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)])]
export const publicImage=(url,v)=>new URL(url,v.canonical).href
export function updateGraph(graph,v,video,changed){
  const list=graph['@graph']
  const find=type=>list.find(node=>node['@type']===type)
  const org=find('Organization'),page=find('WebPage'),site=find('WebSite')
  for(const node of list){
    if(node.url?.startsWith(home))node.url=v.canonical+node.url.slice(home.length)
  }
  site.name=org.name=v.orgName
  org.alternateName=v.shortName
  org.description=v.orgDescription
  org.sameAs=profiles(v)
  org.address.addressLocality=v.city
  org.address.addressCountry=v.country
  if(v.region)org.address.addressRegion=v.region
  page.description=v.desc
  page.image=publicImage(v.socialImage||poster,v)
  if(blank(v.topics).length)page.keywords=blank(v.topics)
  if(blank(v.expertise).length)org.knowsAbout=blank(v.expertise)
  if(blank(v.areas).length)for(const item of [org,...list.filter(n=>n['@type']==='Service')])item.areaServed=blank(v.areas)
  if(v.videoDesc)video.description=v.videoDesc
  if(v.videoPoster)video.thumbnailUrl=publicImage(v.videoPoster,v)
  if(v.videoDate)video.uploadDate=v.videoDate
  if(v.videoSeconds)video.duration='PT'+Number(v.videoSeconds)+'S'
  const omit=type=>{
    page.hasPart=page.hasPart.filter(item=>item['@id']!==find(type)['@id'])
    list.splice(list.indexOf(find(type)),1)
  }
  if(changed&&(!video.uploadDate||!video.thumbnailUrl))omit('VideoObject')
  if(v.faqMarkup==='off')omit('FAQPage')
}
export function documents(v){
  const root=v.canonical
  const bots=['User-agent: *','Allow: /','Disallow: /admin','Disallow: /api/admin']
  if(v.aiSearch==='off')bots.push('','User-agent: OAI-SearchBot','Disallow: /')
  if(v.aiTraining==='off')bots.push('','User-agent: GPTBot','Disallow: /')
  bots.push('','Sitemap: '+root+'sitemap.xml','')
  const news=latest(v)
  const urls=[root,root+'newsroom',...news.map(r=>root+'newsroom/'+r.slug)]
  const loc=v.indexing==='on'?urls.map(url=>'  <url><loc>'+url+'</loc></url>\n').join(''):''
  const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+loc+'</urlset>\n'
  const line=s=>s.replace(/\s+/g,' ').trim()
  const text=['# '+line(v.orgName), '', '> '+line(v.orgDescription),'',root,
    [v.city,v.region,v.country].filter(Boolean).join(', ')]
  if(v.areas)text.push('Areas served: '+line(v.areas))
  if(v.expertise)text.push('Expertise: '+line(v.expertise))
  text.push('','## Services',root+'#services')
  for(let i=0;i<3;i++)text.push('- '+line(v['service'+i+'Name'])+' — '+line(v['service'+i+'Desc']))
  text.push('','## Questions and answers',root+'#questions')
  if(v.answerIntro)text.push(line(v.answerIntro))
  for(const item of v.faq)text.push('','### '+line(item.q),line(item.a))
  if(news.length){
    text.push('','## Press releases',root+'newsroom')
    for(const r of news)text.push('- '+r.date+' · '+line(r.title)+' — '+line(r.summary),root+'newsroom/'+r.slug,'Original release via '+line(r.source)+' — '+r.url)
  }
  text.push('','## Contact',root+'#contact',v.email,v.phone,...profiles(v),'')
  return {'robots.txt':bots.join('\n'),'sitemap.xml':sitemap,'llms.txt':v.aiSummary==='on'?text.join('\n'):''}
}
