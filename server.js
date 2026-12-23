const express=require('express'),{getDatabase}=require('@netlify/database'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');
const {JWT_SECRET,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
let db;const q=async(s,p)=>(await db.query(s,p)).rows,DEFAULTS=require('./content.json');
const app=express();app.set('trust proxy',1);app.use(express.json({limit:'1mb'}));
let ready;app.use((req,res,next)=>(ready||=init()).then(()=>next(),e=>{ready=null;console.error(e);res.status(500).json({error:'Database connection failed. Try again shortly.'})}));
const wrap=f=>(req,res)=>f(req,res).catch(e=>{if(e.code==='23505')return res.status(409).json({error:'That username or email is already registered.'});if(!e.status)console.error(e);res.status(e.status||500).json({error:e.status?e.message:'Server error. Try again.'})});
const fail=(m,s=400)=>{throw Object.assign(Error(m),{status:s})};
const text=(v,label,min,max)=>{v=String(v??'').trim();if(v.length<min||v.length>max)fail(`${label} must be ${min}–${max} characters.`);return v};
const photo=v=>{if(!v)return '';if(v.length>200000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v))fail('Photo must be a small PNG, JPG or WebP.');return v};
const content=async()=>({...DEFAULTS,...Object.fromEntries((await q('select * from content')).map(r=>[r.key,r.value]))});
const COLS='id,name,username,email,avatar,dept,reason,status,role,rank,designation,created';
const auth=(admin,approved)=>(req,res,next)=>wrap(async()=>{let id;try{id=jwt.verify((req.headers.cookie||'').match(/(?:^|; )ldf=([^;]+)/)[1],JWT_SECRET).id}catch{fail('Please log in.',401)}
  const [u]=await q(`select ${COLS} from users where id=$1`,[id]);if(!u)fail('Please log in.',401);
  if(admin&&u.role!=='admin')fail('Admins only.',403);if(approved&&u.status!=='approved')fail('Your membership is not approved yet.',403);req.user=u;next()})(req,res);
const hits=new Map();setInterval(()=>hits.clear(),9e5).unref();
const limit=(req,res,next)=>{const ip=req.headers['x-nf-client-connection-ip']||req.ip,n=(hits.get(ip)||0)+1;hits.set(ip,n);n>30?res.status(429).json({error:'Too many attempts. Wait 15 minutes.'}):next()};
const session=(res,id)=>res.cookie('ldf',jwt.sign({id},JWT_SECRET,{expiresIn:'7d'}),{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV!=='development',maxAge:6048e5});
async function fields(b){const d=(await content()).departments;if(!d.some(x=>x.name===b.dept))fail('Choose a department.');
  const email=text(b.email,'Email',5,100).toLowerCase();if(!/^\S+@\S+\.\S+$/.test(email))fail('Enter a valid email.');
  const username=text(b.username,'Username',3,20).toLowerCase();if(!/^\w+$/.test(username))fail('Username: letters, numbers and _ only.');
  return [text(b.name,'Full name',2,60),username,email,b.dept,text(b.reason,'Reason',10,500),photo(b.avatar)]}
async function create(b,status){const f=await fields(b),pw=text(b.password,'Password',8,72);
  return (await q('insert into users(name,username,email,dept,reason,avatar,hash,status) values($1,$2,$3,$4,$5,$6,$7,$8) returning id',[...f,await bcrypt.hash(pw,11),status]))[0]}
app.post('/api/register',limit,wrap(async(req,res)=>{session(res,(await create(req.body,'pending')).id);res.json({ok:1})}));
app.post('/api/login',limit,wrap(async(req,res)=>{const [u]=await q('select id,hash from users where email=$1',[String(req.body.email||'').trim().toLowerCase()]);
  if(!u||!await bcrypt.compare(String(req.body.password||''),u.hash))fail('Wrong email or password.',401);session(res,u.id);res.json({ok:1})}));
app.post('/api/logout',(req,res)=>res.clearCookie('ldf').json({ok:1}));
app.get('/api/content',wrap(async(req,res)=>res.json(await content())));
app.get('/api/me',auth(),(req,res)=>res.json(req.user));
app.put('/api/me',auth(),wrap(async(req,res)=>{const u=req.user,f=await fields({...u,...req.body});
  await q('update users set name=$1,username=$2,email=$3,dept=$4,reason=$5,avatar=$6 where id=$7',[...f,u.id]);res.json({ok:1})}));
app.get('/api/members',auth(false,true),wrap(async(req,res)=>res.json(await q("select id,name,username,avatar,dept,rank,designation from users where status='approved' order by name"))));
app.get('/api/admin/users',auth(true),wrap(async(req,res)=>res.json(await q(`select ${COLS} from users order by status desc,id desc`))));
app.post('/api/admin/users',auth(true),wrap(async(req,res)=>res.json(await create(req.body,'approved'))));
app.put('/api/admin/users/:id',auth(true),wrap(async(req,res)=>{const id=Number(req.params.id)|0,[u]=await q(`select ${COLS} from users where id=$1`,[id]);if(!u)fail('Member not found.',404);
  const b={...u,...req.body},f=await fields({...b,reason:b.reason||'Added by High Command'});
  if(!['pending','approved','rejected'].includes(b.status))fail('Invalid status.');
  await q('update users set name=$1,username=$2,email=$3,dept=$4,reason=$5,avatar=$6,status=$7,rank=$8,designation=$9 where id=$10',[...f,b.status,text(b.rank,'Rank',1,40),text(b.designation,'Designation',0,60),id]);res.json({ok:1})}));
app.delete('/api/admin/users/:id',auth(true),wrap(async(req,res)=>{const id=Number(req.params.id)|0;if(id===req.user.id)fail('You cannot remove yourself.');await q('delete from users where id=$1',[id]);res.json({ok:1})}));
app.put('/api/admin/content/:key',auth(true),wrap(async(req,res)=>{const k=req.params.key,v=req.body.value;if(!Object.hasOwn(DEFAULTS,k))fail('Unknown section.');
  const list=Array.isArray(DEFAULTS[k]),items=list?v:[v];if(!Array.isArray(items)||items.length>100)fail('Invalid content.');
  for(const o of items){if(!o||typeof o!=='object')fail('Invalid content.');for(const [n,s] of Object.entries(o)){if(typeof s!=='string')fail('Invalid content.');n==='photo'?photo(s):text(s,n,0,5000)}}
  await q('insert into content values($1,$2) on conflict(key) do update set value=$2',[k,JSON.stringify(v)]);res.json({ok:1})}));
async function init(){
  if(!db){db=getDatabase().pool;db.on('error',e=>console.error(e))}
  if(ADMIN_EMAIL&&ADMIN_PASSWORD){
    await q("insert into users(name,username,email,hash,dept,reason,status,role,rank) values('Site Administrator',$1,$2,$3,'High Command','Administrator','approved','admin','Commander') on conflict(email) do update set hash=$3,role='admin',status='approved'",['hq_'+Date.now().toString(36),ADMIN_EMAIL.toLowerCase(),await bcrypt.hash(ADMIN_PASSWORD,11)]);
    await q("delete from users where email='admin@ldf.local'");
    return;
  }
  console.warn('ADMIN_EMAIL and ADMIN_PASSWORD are not set, so a placeholder admin account was created. Log in with admin@ldf.local / changeme123 until you set ADMIN_EMAIL and ADMIN_PASSWORD.');
  await q("insert into users(name,username,email,hash,dept,reason,status,role,rank) values('Placeholder Admin','hq_placeholder','admin@ldf.local',$1,'High Command','PLACEHOLDER ADMIN — replace by setting ADMIN_EMAIL and ADMIN_PASSWORD','approved','admin','Commander (placeholder)') on conflict(email) do update set hash=$1,role='admin',status='approved'",[await bcrypt.hash('changeme123',11)]);
}
module.exports=app;
