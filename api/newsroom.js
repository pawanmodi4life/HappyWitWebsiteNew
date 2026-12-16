import {read} from '../cms/storage.js'
import {initial,render} from '../cms/render.js'
export default async function handler(req,res){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Cache-Control','no-store')
  try{
    const {data}=await read('content.json')
    const html=render(data?.live||initial,req.query.slug||'')
    if(!html){
      res.setHeader('X-Robots-Tag','noindex')
      return res.status(404).end('<!doctype html><title>Release unavailable</title><p>This release is unavailable. <a href="/newsroom">View the HappyWit newsroom</a></p>')
    }
    res.setHeader('Cache-Control','public,max-age=0,must-revalidate')
    res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=15')
    res.end(html)
  }catch(e){
    console.error('Newsroom unavailable',e.name)
    res.status(503).end('<!doctype html><title>HappyWit</title><p>The newsroom is temporarily unavailable. <a href="/">Return to HappyWit</a></p>')
  }
}
