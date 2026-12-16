import assert from 'node:assert/strict'
import {render,validate,initial,withDefaults} from '../cms/render.js'
import {settings,documents} from '../cms/discovery.js'

const html=v=>render({...initial,...v})
const graph=v=>JSON.parse(html(v).match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph']
const by=(nodes,type)=>nodes.find(n=>n['@type']===type)
const old=structuredClone(initial)
for(const f of settings)delete old[f.key]
assert.deepEqual(withDefaults(old),initial)
assert.equal(render(old),render(initial))
assert(!html().includes('{{'))
const test={...initial,orgName:'HappyWit & Co',area:'example',areas:'Delhi, Mumbai',region:'Delhi',expertise:'Films, Events',profiles:'https://example.org/profile',faq:[{topics:'events',q:'Do you handle launches?',a:'We manage launches in Delhi.'}],answerIntro:'Plan with us.',socialTitle:'A <new> launch',socialImage:'/api/media?file='+'a'.repeat(40)+'.png',googleVerify:'test-only',topics:'events, exhibitions',videoSeconds:'42'}
const nodes=graph(test)
const org=by(nodes,'Organization')
assert.equal(org.name,test.orgName)
assert.equal(org.sameAs.at(-1),test.profiles)
assert.deepEqual(org.knowsAbout,['Films','Events'])
assert.equal(org.address.addressRegion,'Delhi')
assert.deepEqual(by(nodes,'Service').areaServed,['Delhi','Mumbai'])
assert.equal(by(nodes,'FAQPage').mainEntity[0].acceptedAnswer.text,test.faq[0].a)
assert.equal(by(nodes,'VideoObject').duration,'PT42S')
assert(!by(graph({faqMarkup:'off'}),'FAQPage'))
assert(html({...test,faqMarkup:'off'}).includes(test.faq[0].a))
assert(html(test).includes('content="A &lt;new&gt; launch"'))
assert(html(test).includes('content="https://www.happywitevents.com/api/media?file='))
assert(html(test).includes('name="google-site-verification" content="test-only"'))
assert(html({indexing:'off',snippets:'off'}).includes('noindex, follow, max-image-preview:large, nosnippet'))
assert(!html({orgDescription:'</script><img onerror=x>'}).includes('</script><img onerror=x>'))
for(const bad of [{canonical:'https://example.org/'},{profiles:'javascript:alert(1)'},{socialImage:'javascript:bad'},{videoDate:'2025-02-29'},{googleVerify:'"><script>'},{aiSearch:'no'}])assert.throws(()=>html(bad))
const offline=documents({...test,indexing:'off',aiSummary:'off',aiTraining:'off'})
assert(!offline['sitemap.xml'].includes('<loc>'))
assert(!offline['llms.txt'])
assert(offline['robots.txt'].includes('GPTBot\nDisallow: /'))
assert(!offline['robots.txt'].includes('OAI-SearchBot'))
const live=documents({...test,private:'draft-canary'})
assert(live['llms.txt'].includes(test.faq[0].a))
assert(!live['llms.txt'].includes('draft-canary'))
assert(live['sitemap.xml'].includes(test.canonical))
console.log('Discovery tests passed')

// Upgrade an older content record without replacing edited answers, images or verification.
const {fields:legacyFields,faq}=JSON.parse((await import('node:fs')).readFileSync('cms/content.json','utf8'))
const legacy={...Object.fromEntries(legacyFields.map(f=>[f.key,f.value])),faq}
assert.deepEqual(validate(legacy),initial)
const edited={...legacy,title:'My existing title',faq:[{...faq[0],a:'Our custom answer.'},faq[1]],socialImage:'https://example.org/art.png',bingVerify:'saved-id',siteLogo:'https://example.org/logo.png'}
const upgraded=validate(edited)
assert.equal(upgraded.title,edited.title)
assert.equal(upgraded.siteLogo,edited.siteLogo)
assert.equal(upgraded.faq[0].a,edited.faq[0].a)
assert.equal(upgraded.faq[1].a,initial.faq[1].a)
assert.equal(upgraded.socialImage,edited.socialImage)
assert.equal(upgraded.bingVerify,edited.bingVerify)
assert.equal(upgraded.socialAlt,'')
assert.equal(validate({...upgraded,topics:''}).topics,'')
assert.equal(validate({...legacy,film:'https://example.org/another.mp4'}).videoDate,'')
assert.deepEqual(validate(initial),initial)
console.log('Search content migration and custom edit tests passed')
