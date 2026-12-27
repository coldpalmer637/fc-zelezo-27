const WebSocket = require("ws");
const http = require("http");
const server = http.createServer((req,res)=>{res.writeHead(200,{"content-type":"text/plain; charset=utf-8"});res.end("FC ŽELEZO 27 multiplayer server běží.");});
const wss = new WebSocket.Server({server});
const rooms = new Map();
const randCode=()=>String(Math.floor(100000+Math.random()*900000));
function fresh(){return {score:[0,0],ball:{x:380,y:220,vx:0,vy:0},players:[{x:170,y:220},{x:590,y:220}],inputs:[{},{}],last:Date.now()};}
function send(ws,obj){if(ws&&ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj))}
function broadcast(room,obj){room.clients.forEach(c=>send(c,obj))}
function snapshot(room){return {score:room.state.score,ball:room.state.ball,players:room.state.players.map(p=>({x:p.x,y:p.y})),connected:room.clients.map(Boolean)}}
function leave(ws){const r=ws.room;if(!r)return;const slot=ws.slot;r.clients[slot]=null;ws.room=null;broadcast(r,{type:"opponent-left"});if(!r.clients[0]&&!r.clients[1])rooms.delete(r.code);}
wss.on("connection",ws=>{
 ws.on("message",raw=>{
  let m;try{m=JSON.parse(raw)}catch{return}
  if(m.type==="create"){
   let code;do{code=randCode()}while(rooms.has(code));
   const r={code,clients:[ws,null],state:fresh()};rooms.set(code,r);ws.room=r;ws.slot=0;
   send(ws,{type:"created",code,playerId:"p1",slot:0,message:"Místnost vytvořena. Pošli kód soupeři.",state:snapshot(r)});
  }else if(m.type==="join"){
   const r=rooms.get(String(m.code||""));
   if(!r){send(ws,{type:"error",message:"Místnost s tímto kódem neexistuje."});return}
   if(r.clients[1]){send(ws,{type:"error",message:"Místnost už je plná."});return}
   r.clients[1]=ws;ws.room=r;ws.slot=1;
   send(ws,{type:"joined",code:r.code,playerId:"p2",slot:1,message:"Připojeno! Soupeř je ve hře.",state:snapshot(r)});
   broadcast(r,{type:"state",state:snapshot(r)});
  }else if(m.type==="leave"){leave(ws)}
  else if(ws.room&&m.type==="input"){ws.room.state.inputs[ws.slot]=m.keys||{}}
  else if(ws.room&&m.type==="shoot"){
   const r=ws.room,p=r.state.players[ws.slot],b=r.state.ball;
   const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy);
   if(d<75){const n=Math.max(1,d);b.vx=(dx/n)*10*(ws.slot===0?1:1);b.vy=(dy/n)*10;}
  }
 });
 ws.on("close",()=>leave(ws));
});
setInterval(()=>{
 for(const r of rooms.values()){
  const s=r.state;
  s.players.forEach((p,i)=>{
   const k=s.inputs[i]||{},speed=4;
   if(k.up)p.y-=speed;if(k.down)p.y+=speed;if(k.left)p.x-=speed;if(k.right)p.x+=speed;
   p.x=Math.max(25,Math.min(735,p.x));p.y=Math.max(25,Math.min(415,p.y));
  });
  const b=s.ball;b.x+=b.vx;b.y+=b.vy;b.vx*=.985;b.vy*=.985;
  if(b.y<20||b.y>420)b.vy*=-.8;
  if(b.x<12||b.x>748){
   if(b.y>145&&b.y<295){s.score[b.x<12?1:0]++;s.ball={x:380,y:220,vx:0,vy:0};}
   else b.vx*=-.8;
  }
  r.clients.forEach(c=>send(c,{type:"state",state:snapshot(r)}));
 }
},50);
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log("FC ŽELEZO 27 server běží na portu "+PORT));
