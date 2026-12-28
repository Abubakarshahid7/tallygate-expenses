import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {build} from './server.mjs'
test('expense API',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'tallygate-'))
 let server,url,id
 async function open(){
   server=build(join(dir,'test.sqlite')).listen(0,'127.0.0.1')
   await once(server,'listening')
   url='http://127.0.0.1:'+server.address().port
 }
 async function close(){server.close();await once(server,'close')}
 await open()
 t.after(async()=>{await close();rmSync(dir,{recursive:true})})
 const send=(method,data)=>fetch(url+'/claims',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const list=()=>fetch(url+'/claims').then(r=>r.json())
 const claim={team:'UX',purpose:'Testing',amount:520}
 await t.test('renders page and seeds once',async()=>{
   const html=await (await fetch(url)).text()
   new Function(html.split('<script>')[1].split('</script>')[0])
   assert.equal((await list()).length,3)
 })
 await t.test('rejects invalid amounts',async()=>{
   for(const amount of [-1,0,1.2,10000001])assert.equal((await send('POST',{...claim,amount})).status,422)
 })
 await t.test('creates pending claim',async()=>{
   id=(await (await send('POST',claim)).json()).id
   assert.equal((await list())[0].status,'Pending')
 })
 await t.test('requires reason and allows one decision only',async()=>{
   const data={id,status:'Approved',note:'OK'}
   assert.equal((await send('PATCH',{...data,note:' '})).status,422)
   assert.equal((await send('PATCH',data)).status,200)
   assert.equal((await send('PATCH',{...data,status:'Declined'})).status,409)
 })
 await t.test('persists after restart',async()=>{
   await close();await open()
   const rows=await list()
   assert.equal(rows.length,4);assert.equal(rows[0].status,'Approved')
   assert.equal(rows[0].note,'OK')
 })
})
