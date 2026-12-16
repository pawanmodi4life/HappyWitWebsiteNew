import {createHmac,scrypt,randomBytes,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {read,write,post,noCache,fail,check,upload,inbox,remove,hash,uid} from '../cms/storage.js'
import {documents} from '../cms/discovery.js'
import {initial,fields,validate,render,withDefaults} from '../cms/render.js'

const ID='hello@happywitevents.com'
const cookieName='__Host-hwadmin'
const derive=async (p,s)=>(await promisify(scrypt)(p,s,64,{N:32768,r:8,p:2,maxmem:64*1024*1024})).toString('hex')
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)))
const sign=(auth,value)=>createHmac('sha256',auth.secret).update(value).digest('hex')
function session(req,auth){
  const token=(req.headers.cookie||'').split('; ').find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||''
  const [expiry,nonce,sig]=token.split('.')
  return Boolean(auth&&Number(expiry)>Date.now()&&equal(sig,sign(auth,expiry+'.'+nonce)))
}
function setCookie(res,auth){
  const value=(Date.now()+28800000)+'.'+uid()
  res.setHeader('Set-Cookie',cookieName+'='+(auth?value+'.'+sign(auth,value):'')+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(auth?28800:0))
}
async function credentials(password){
  check(typeof password==='string'&&password.trim().length>=12&&password.length<=128&&password!==ID,'Choose a password of 12 to 128 characters.')
  const salt=randomBytes(24).toString('hex')
  return {salt,verifier:await derive(password,salt),secret:uid()+uid()}
}
async function limitLogin(req){
  const ip=req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'unknown'
  const path='login/'+hash(String(ip))+'.json'
  const {data,etag}=await read(path)
  const attempts=(data||[]).filter(t=>Date.now()-t<600000)
  check(attempts.length<10,'Too many attempts. Try again in 10 minutes.',429)
  await write(path,[...attempts,Date.now()],etag)
}
export default async function handler(req,res){
  noCache(res)
  try{
    const b=req.method==='GET'?{action:'status'}:post(req)
    if(b.action==='logout'){setCookie(res,null);return res.json({ok:true})}
    const {data:auth,etag:authTag}=await read('account.json')
    const signed=session(req,auth)
    if(b.action==='status')return res.json({signed,setup:!auth,configured:Boolean(auth||process.env.CMS_SETUP_HASH)})
    if(b.action==='setup'||b.action==='login'){
      await limitLogin(req)
      check(b.login?.trim().toLowerCase()===ID&&typeof b.password==='string'&&b.password.length<=128,'Check your sign-in details.',401)
      let current=auth
      if(b.action==='setup'){
        check(!auth&&typeof b.code==='string'&&equal(hash(b.code.trim()),process.env.CMS_SETUP_HASH),'Invalid or already used setup code.',403)
        current=await credentials(b.password)
        await write('account.json',current)
      }else{
        check(auth&&equal(await derive(b.password,auth.salt),auth.verifier),'Check your sign-in details.',401)
      }
      setCookie(res,current)
      return res.json({ok:true})
    }
    check(signed,'Sign in again to continue.',401)
    if(b.action==='password'){
      await limitLogin(req)
      check(typeof b.current==='string'&&b.current.length<=128&&equal(await derive(b.current,auth.salt),auth.verifier),'Current password is incorrect.',403)
      const next=await credentials(b.password)
      await write('account.json',next,authTag)
      setCookie(res,next)
      return res.json({ok:true})
    }
    if(b.action==='upload')return res.json({url:await upload(b.file)})
    if(b.action==='inbox')return res.json(await inbox(b.cursor))
    if(b.action==='delete'){await remove(b.id);return res.json({ok:true})}
    if(b.action==='inspect'){
      const content=validate(b.content)
      const head=render(content).split('</head>')[0]
      const graph=JSON.parse(head.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])
      return res.json({files:{'Structured data':JSON.stringify(graph,null,2),'Meta tags':head.slice(head.indexOf('<title>'),head.indexOf('<script defer')),...documents(content)}})
    }
    if(b.action==='preview')return res.json({html:render(b.content,typeof b.release==='string'?b.release:null)?.replace('<script defer src="/studio/analytics.js"></script>','').replace('id="brief"','id="brief" inert')})
    const {data,etag}=await read('content.json')
    const state=data||{version:0,live:initial,draft:null,previous:null}
    // Older drafts, live content and rollbacks predate the branding controls.
    for(const key of ['live','draft','previous']){
      if(state[key])state[key]=withDefaults(state[key])
    }
    if(b.action==='load')return res.json({fields,state})
    check(b.version===state.version,'A newer version exists. Refresh before saving.',409)
    // A tab opened before this release can still submit its existing draft.
    check(b.content&&typeof b.content==='object'&&!Array.isArray(b.content),'Missing draft content.')
    const submitted={...(state.draft||state.live),...b.content}
    if(!b.content.searchEdition)delete submitted.searchEdition
    const now=new Date().toISOString()
    if(b.action==='save'){
      state.draft=validate(submitted)
      state.updated=now
    }else if(b.action==='publish'){
      state.previous=state.live
      state.live=validate(submitted)
      state.draft=null
      state.published=now
    }else{check(false)}
    state.version++
    await write('content.json',state,etag)
    return res.json({state})
  }catch(e){return fail(res,e)}
}
