import {check,fail,hash,post,noCache,read,uid,write} from '../cms/storage.js'
const clean=(v,n)=>{check(typeof v==='string'&&v.trim()&&v.length<=n,'Please check the required fields.');return v.trim()}
export default async function handler(req,res){
  noCache(res)
  try{
    const b=post(req)
    check(!b._honey)
    const email=clean(b.email,150)
    check(/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email),'Check your email address.')
    const name=clean(b.name,80),service=clean(b.service,120),message=clean(b.message,950)
    const now=Date.now()
    const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'unknown')
    const key='limits/'+hash('brief-'+ip)+'.json'
    const limit=await read(key)
    const recent=(limit.data||[]).filter(x=>now-x.t<600000)
    const fingerprint=hash(JSON.stringify([name,email,service,message]))
    check(recent.length<6,'Too many submissions. Please email us or use WhatsApp.',429)
    const id=String(9999999999999-now)+'-'+uid()
    await write(key,[...recent,{t:now,fingerprint}],limit.etag)
    const created=new Date(now).toISOString()
    await write('inbox/'+id+'.json',{created,id,name,email,service,message})
    return res.status(201).json({saved:true})
  }catch(e){return fail(res,e)}
}
