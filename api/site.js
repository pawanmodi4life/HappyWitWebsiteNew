import {read} from '../cms/storage.js'
import {initial,render} from '../cms/render.js'
export default async function handler(req,res){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Cache-Control','public,max-age=0,must-revalidate')
  try{
    const {data}=await read('content.json')
    const page=render(data?.live||initial)
    res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=15')
    res.end(page)
  }catch(e){
    console.error('Homepage fallback',e.name)
    res.setHeader('Cache-Control','no-store')
    res.end(render(initial))
  }
}
