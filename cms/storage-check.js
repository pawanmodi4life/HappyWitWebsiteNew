import {read,write,uid,root} from './storage.js'
import {del} from '@vercel/blob'
import {initial,validate} from './render.js'
import fs from 'node:fs'
if(process.env.VERCEL_ENV==='preview'&&process.env.BLOB_READ_WRITE_TOKEN){
  const file='checks/'+uid()+'.json'
  let created=false
  try {
    console.log('CMS check version',JSON.parse(fs.readFileSync('node_modules/@vercel/blob/package.json')).version)
    const content={version:1,live:validate(initial),draft:initial,previous:null}
    const put=await write(file,content)
    created=true
    console.log('CMS check new',Boolean(put.etag))
    const {data,etag}=await read(file)
    console.log('CMS check read',data?.version,etag?.length,etag===put.etag,etag?.startsWith('"'))
    await write(file,{...content,version:2,live:validate(initial),previous:initial,draft:null},etag)
    console.log('CMS check updated',(await read(file)).data.version)
  }catch(e){
    console.log('CMS check failed',e.constructor.name,String(e.message).replace(/[a-zA-Z0-9_-]{20,}/g,'…').slice(0,180))
  }finally{
    if(created)await del(root+file)
  }
}
