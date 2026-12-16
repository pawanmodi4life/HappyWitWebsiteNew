import assert from 'node:assert/strict'
import {del} from '@vercel/blob'
import {read,write,uid,root,fail} from '../cms/storage.js'
import {initial,validate,render} from '../cms/render.js'

assert.equal(process.env.VERCEL_ENV,'preview')
assert.equal(root,'preview/')
const file='checks/'+uid()+'.json'
let created=false
try{
  const draft=validate({...initial,siteLogo:'/api/media?file='+uid()+'.png'})
  await write(file,{version:1,live:initial,draft:null})
  created=true
  const first=await read(file)
  assert(first.etag)
  await write(file,{...first.data,draft,version:2},first.etag)
  const saved=await read(file)
  assert.deepEqual(saved.data.draft,draft)
  assert.equal(saved.data.live.siteLogo,initial.siteLogo)
  console.log('CMS check save draft passed')
  await write(file,{live:saved.data.draft,previous:saved.data.live,draft:null,version:3},saved.etag)
  const published=await read(file)
  assert.equal(published.data.version,3)
  assert.equal(render(published.data.live).split(draft.siteLogo).length-1>=3,true)
  assert.deepEqual(published.data.previous,initial)
  console.log('CMS check publish and read back passed')
  await assert.rejects(write(file,first.data,saved.etag),error=>{
    const response={status(n){this.code=n;return this},json(){return this.code}}
    return fail(response,error)===409
  })
  assert.equal((await read(file)).data.version,3)
  console.log('CMS check simultaneous editing conflict passed')
}finally{
  if(created)await del(root+file)
}
