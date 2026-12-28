import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export function build(file='claims.sqlite'){
  const db=new DatabaseSync(file)
  db.exec(`CREATE TABLE IF NOT EXISTS claims(
    id INTEGER PRIMARY KEY, team TEXT NOT NULL, purpose TEXT NOT NULL,
    amount INTEGER NOT NULL CHECK(amount>0), status TEXT DEFAULT 'Pending',
    note TEXT DEFAULT '', submitted TEXT DEFAULT CURRENT_TIMESTAMP, decided TEXT)`)
  const insert=db.prepare('INSERT INTO claims(team,purpose,amount) VALUES(?,?,?)')
  if(!db.prepare('SELECT id FROM claims LIMIT 1').get()){
    insert.run('Design','Prototype printing',3200)
    insert.run('Operations','Client site travel',6800)
    insert.run('Engineering','Build runner credits',12400)
  }
  const page=readFileSync(new URL('index.html',import.meta.url))
  const server=createServer(async(req,res)=>{
    function reply(code,data){
      res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'})
      res.end(JSON.stringify(data))
    }
    if(req.method==='GET' && req.url==='/'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(page)
    }
    if(req.url!=='/claims') return reply(404,'Unknown route')
    if(req.method==='GET') return reply(200,db.prepare('SELECT * FROM claims ORDER BY id DESC').all())
    if(!['POST','PATCH'].includes(req.method)) return reply(405,'Unsupported method')
    if(req.headers['content-type']!=='application/json'||(req.headers.origin && req.headers.origin!=='http://'+req.headers.host)) return reply(403,'Use local JSON requests')
    try{
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;if(raw.length>4096)return reply(413,'Request too large')}
      const {team,purpose,amount,id,status,note}=JSON.parse(raw)
      const valid=(v,max)=>typeof v==='string' && v.trim().length>0 && v.length<=max
      if(req.method==='POST'){
        if(!valid(team,32)||!valid(purpose,100)||!Number.isSafeInteger(amount)||amount<1||amount>10000000)return reply(422,'Check team, purpose and whole rupees')
        return reply(201,{id:insert.run(team.trim(),purpose.trim(),amount).lastInsertRowid})
      }
      if(!Number.isSafeInteger(id)||!['Approved','Declined'].includes(status)||!valid(note,200))return reply(422,'A decision and review note are required')
      const result=db.prepare("UPDATE claims SET status=?,note=?,decided=CURRENT_TIMESTAMP WHERE id=? AND status='Pending'").run(status,note.trim(),id)
      return result.changes?reply(200,{id}):reply(409,'Claim missing or already reviewed. Refresh the queue.')
    }catch(e){return reply(e instanceof SyntaxError||e instanceof TypeError?400:500,'Request could not be processed')}
  })
  server.on('close',()=>db.close())
  return server
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  build().listen(3417,'127.0.0.1',()=>console.log('http://127.0.0.1:3417'))
