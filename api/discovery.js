import {read} from '../cms/storage.js'
import {validate,initial} from '../cms/render.js'
import {documents} from '../cms/discovery.js'

export default async function handler(req,res){
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','public,max-age=0,must-revalidate')
  const file=req.query.file
  if(!['robots.txt','sitemap.xml','llms.txt'].includes(file))return res.status(404).end()
  res.setHeader('Content-Type',(file==='sitemap.xml'?'application/xml':'text/plain')+'; charset=utf-8')
  try{
    const {data}=await read('content.json')
    const body=documents(validate(data?.live||initial))[file]
    if(!body)return res.status(404).end()
    res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=15')
    res.end(body)
  }catch(e){
    console.error('Discovery file unavailable',e.name)
    res.setHeader('Cache-Control','no-store')
    res.status(503).end()
  }
}
