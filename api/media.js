import {image,fail} from '../cms/storage.js'
export default async function handler(req,res){
  try {
    const file=req.query.file
    const bytes=await image(file)
    res.setHeader('Content-Type','image/'+file.split('.').pop())
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cache-Control','public, max-age=31536000, immutable')
    res.end(bytes)
  } catch(e){fail(res,e)}
}
