import {get,put,del,list,BlobPreconditionFailedError} from '@vercel/blob'
import {randomBytes,createHash} from 'node:crypto'

export const root=process.env.VERCEL_ENV==='production'?'live/':'preview/'
export const uid=()=>randomBytes(20).toString('hex')
export const hash=value=>createHash('sha256').update(value).digest('hex')
export function check(valid,message='Invalid request',status=400){
  if(!valid) throw Object.assign(new Error(message),{http:status})
}
export function fail(res,err){
  if(err instanceof BlobPreconditionFailedError||err.name==='BlobPreconditionFailedError'||err.name==='BlobAlreadyExistsError')
    return res.status(409).json({error:'Another update was saved. Refresh before editing again.'})
  if(err.http)return res.status(err.http).json({error:err.message})
  console.error('CMS operation failed',err.constructor?.name||err.name,err.code||'')
  return res.status(503).json({error:'Storage is temporarily unavailable. Please try again.'})
}
export async function read(path){
  const result=await get(root+path,{access:'private',useCache:false})
  if(!result)return {data:null}
  // GET may include the HTTP weak validator wrapper W/"…". Blob's
  // conditional write compares the underlying version, without that wrapper.
  const etag=result.blob.etag.replace(/^W\//,'').replace(/^"(.*)"$/,'$1')
  return {data:await new Response(result.stream).json(),etag}
}
export async function write(path,data,etag){
  return put(root+path,JSON.stringify(data),{access:'private',contentType:'application/json',addRandomSuffix:false,...(etag?{allowOverwrite:true,ifMatch:etag}:{})})
}
export function post(req){
  check(req.method==='POST','POST required',405)
  check(req.headers.origin==='https://'+req.headers.host&&req.headers['content-type']?.split(';')[0]==='application/json','Request origin rejected',403)
  check(req.body && typeof req.body==='object' && !Array.isArray(req.body))
  return req.body
}
export function noCache(res){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('X-Content-Type-Options','nosniff')
}
export async function inbox(cursor){
  const {blobs,cursor:next}=await list({prefix:root+'inbox/',limit:20,cursor:cursor||undefined})
  const items=await Promise.all(blobs.map(async file=>(await read(file.pathname.slice(root.length))).data))
  return {items:items.filter(Boolean),cursor:next||null}
}
export function remove(id){
  check(/^\d{13}-[a-f0-9]{40}$/.test(id))
  return del(root+'inbox/'+id+'.json')
}
export async function upload(value){
  check(typeof value==='string'&&value.length<3000000,'Choose an image under 2 MB.')
  const bytes=Buffer.from(value,'base64')
  const type=bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':bytes.subarray(0,3).toString('hex')==='ffd8ff'?'jpeg':bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP'?'webp':''
  check(type&&bytes.length<=2097152,'Use a PNG, JPEG or WebP under 2 MB.')
  const name=uid()+'.'+type
  await put(root+'images/'+name,bytes,{access:'private',contentType:'image/'+type,addRandomSuffix:false})
  return '/api/media?file='+name
}
export async function image(file){
  check(typeof file==='string'&&/^[a-f0-9]{40}\.(png|jpeg|webp)$/.test(file),'Missing image',404)
  const result=await get(root+'images/'+file,{access:'private'})
  check(result,'Missing image',404)
  return Buffer.from(await new Response(result.stream).arrayBuffer())
}
