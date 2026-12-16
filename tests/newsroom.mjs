import assert from 'node:assert/strict'
import {initial,render,validate,withDefaults} from '../cms/render.js'
import {documents} from '../cms/discovery.js'
const {news,...legacy}=initial
const graph=page=>JSON.parse(page.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph']
assert.deepEqual(validate(legacy).news,news)
assert.equal(withDefaults(legacy).news.length,2)
const home=render(legacy)
assert(home.indexOf('id="newsroom"')>home.indexOf('id="team"')&&home.indexOf('id="newsroom"')<home.indexOf('id="questions"'))
const archive=render(initial,'')
assert.equal(graph(archive).find(n=>n['@type']==='CollectionPage').mainEntity.itemListElement.length,2)
assert(!archive.includes('brand-opening'))
assert(!archive.includes('id="brief"'))
assert(archive.includes('/#contact'))
const files=documents(initial)
for(const r of news){
  const url=initial.canonical+'newsroom/'+r.slug
  const html=render(legacy,r.slug)
  for(const page of [archive,home,html]){
    assert(!page.includes('undefined')&&!page.includes('{{'))
    assert(page.includes(r.url))
    assert(page.includes(r.image))
  }
  assert(html.includes('rel="canonical" href="'+url+'"'))
  const article=graph(html).find(n=>n['@type']==='Article')
  assert.equal(article.datePublished,r.date)
  assert.equal(article.citation,r.url)
  assert.equal(article.image,r.image)
  assert.equal(article.url,url)
  assert(files['sitemap.xml'].includes(url)&&files['llms.txt'].includes(url))
}
const extra={...news[0],title:'<script>bad</script>',slug:'test-story',date:'2026-12-01',body:'</script><img onerror=bad>'}
const more={...initial,news:[...news,extra]}
const listing=render(more,'')
assert(listing.indexOf('test-story')<listing.indexOf(news[0].slug))
assert(!render(more,'test-story').includes('<img onerror=bad>'))
assert(!render(more,'test-story').includes('<script>bad'))
assert(!render({...initial,news:[]}).includes('id="newsroom"'))
assert.equal(render({...initial,news:[]},news[0].slug),null)
assert.equal(render(initial,'missing-story'),null)
for(const invalid of [{url:'javascript:alert(1)'},{slug:news[0].slug},{date:'2026-02-29'},{image:'data:anything'},{slug:'../test'}])assert.throws(()=>validate({...initial,news:[...news,{...extra,...invalid}]}))
console.log('Newsroom rendering, validation, publication dates, links and search files passed')
