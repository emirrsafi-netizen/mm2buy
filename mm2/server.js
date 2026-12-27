// Çalıştır: node server.js  (Node 18+), sonra http://localhost:3000
const http=require("http"),fs=require("fs"),crypto=require("crypto"),path=require("path");
const PAGE=path.join(__dirname,"mm2buy__1__1.html");
const WORDS="apple river cloud tiger lemon forest moon ocean candy pencil garden rocket purple puppy window banana".split(" ");
const pending=new Map(),TTL=10*60*1000;
async function roblox(url,opt){const r=await fetch(url,opt);if(!r.ok)throw new Error("roblox "+r.status);return r.json()}
function send(res,code,obj){res.writeHead(code,{"Content-Type":"application/json"});res.end(JSON.stringify(obj))}
http.createServer(async(req,res)=>{
try{
if(req.method==="GET"&&req.url.split(/[?#]/)[0]==="/"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});return fs.createReadStream(PAGE).pipe(res)}
if(req.method!=="POST")return send(res,404,{error:"Not found"});
let body="";for await(const c of req){body+=c;if(body.length>2000)return send(res,413,{error:"Too large"})}
const data=JSON.parse(body||"{}");
for(const[k,v]of pending)if(v.exp<Date.now())pending.delete(k);
if(req.url==="/api/start"){
if(pending.size>500)return send(res,429,{error:"Too many requests, try later."});
const r=await roblox("https://users.roblox.com/v1/usernames/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({usernames:[String(data.username||"").trim()],excludeBannedUsers:true})});
const u=r.data&&r.data[0];if(!u)return send(res,404,{error:"Roblox user not found."});
const phrase="mm2buy "+Array.from({length:4},()=>WORDS[crypto.randomInt(WORDS.length)]).join(" ");
const ticket=crypto.randomUUID();pending.set(ticket,{id:u.id,name:u.name,phrase,exp:Date.now()+TTL});
return send(res,200,{ticket,phrase});
}
if(req.url==="/api/check"){
const p=pending.get(data.ticket);if(!p)return send(res,400,{error:"Code expired. Start again."});
const u=await roblox("https://users.roblox.com/v1/users/"+p.id);
let found=String(u.description||"").toLowerCase().includes(p.phrase);
if(!found){const page=await fetch("https://www.roblox.com/users/"+p.id+"/profile");found=page.ok&&(await page.text()).toLowerCase().includes(p.phrase)}
if(!found)return send(res,400,{error:"Code not found in your About yet."});
pending.delete(data.ticket);return send(res,200,{name:p.name});
}
send(res,404,{error:"Not found"});
}catch(e){console.error(e.message);send(res,502,{error:"Could not reach Roblox. Try again."})}
}).listen(process.env.PORT||3000,()=>console.log("http://localhost:"+(process.env.PORT||3000)));
