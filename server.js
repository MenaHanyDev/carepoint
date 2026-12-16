const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const DIR=process.env.DATA_DIR||__dirname,FILE=path.join(DIR,'data.json'),TIMES=['09:00','09:30','10:00','10:30','11:00','11:30','12:00','13:00','13:30','14:00'];
const hash=(p,s=crypto.randomBytes(16).toString('hex'))=>s+':'+crypto.scryptSync(p,s,32).toString('hex');
const check=(p,h)=>crypto.timingSafeEqual(Buffer.from(hash(p,h.split(':')[0])),Buffer.from(h));
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
let db;
if(fs.existsSync(FILE))db=JSON.parse(fs.readFileSync(FILE));else{
 const pw=process.env.ADMIN_PASSWORD||'Clinic@2026';
 const user=(id,name,email,role,specialty='')=>({id,name,email,pass:hash(pw),role,specialty});
 db={users:[user(1,'Admin','admin@clinic.local','Admin'),user(2,'Dr. Omar Hassan','doctor@clinic.local','Doctor','Cardiology'),user(3,'Reception','reception@clinic.local','Reception'),user(4,'Manager','manager@clinic.local','Manager'),user(5,'Sara Ahmed','sara@clinic.local','Patient')],svc:[{name:'Consultation',fee:400},{name:'Follow-up',fee:200}],a:[],wait:[],log:[],next:6,ref:101};
 save()}
function save(){fs.writeFileSync(FILE+'.tmp',JSON.stringify(db));fs.renameSync(FILE+'.tmp',FILE)}
const sessions=new Map(),fails=new Map();
const fail=(m,c=400)=>{throw Object.assign(new Error(m),{code:c})};
const need=(c,m='Not allowed')=>c||fail(m,403);
const text=v=>String(v||'').trim().slice(0,80)||fail('Fill in all fields');
function addUser(b,role){const email=text(b.email).toLowerCase();if(!/^\S+@\S+\.\S+$/.test(email))fail('Enter a valid email');if(db.users.some(u=>u.email==email))fail('This email already has an account');if(String(b.password||'').length<8)fail('Password needs 8 characters or more');
 const u={id:db.next++,name:text(b.name),email,pass:hash(b.password),role,specialty:role=='Doctor'?text(b.specialty):''};db.users.push(u);return u}
const live=a=>!['Cancelled','No-show'].includes(a.status);
function state(u){const staff=['Admin','Reception','Manager'].includes(u.role);
 return{me:{name:u.name,role:u.role},today:today(),times:TIMES,svc:db.svc,
 doctors:db.users.filter(x=>x.role=='Doctor').map(x=>({id:x.id,name:x.name,specialty:x.specialty})),
 taken:db.a.filter(live).map(a=>[a.doctor,a.date,a.time]),
 a:db.a.filter(a=>staff||(u.role=='Doctor'?a.doctor==u.id:a.patientId==u.id)),
 wait:['Admin','Reception'].includes(u.role)?db.wait:[],log:u.role=='Admin'?db.log.slice(-15).reverse():[]}}
function act(u,name,b){
 const is=(...r)=>need(r.includes(u.role)),a=db.a.find(x=>x.id==b.id);
 const own=()=>{need(a);if(u.role=='Patient')need(a.patientId==u.id);if(u.role=='Doctor')need(a.doctor==u.id)};
 const from=s=>a.status==s||fail('This appointment is '+a.status);
 const slot=(d,date,time)=>{if(!db.users.some(x=>x.id==d&&x.role=='Doctor'))fail('Choose a doctor');if(!/^\d{4}-\d\d-\d\d$/.test(date)||date<today())fail('Choose today or a later date');if(!TIMES.includes(time))fail('Choose a time');if(db.a.some(x=>live(x)&&x.doctor==d&&x.date==date&&x.time==time))fail('That time is taken')};
 if(name=='book'){is('Patient','Reception','Admin');const s=db.svc[b.service]||fail('Choose a service');slot(+b.doctor,b.date,b.time);const p=u.role=='Patient';
  db.a.push({id:db.ref++,patientId:p?u.id:0,patient:p?u.name:text(b.patient),doctor:+b.doctor,date:b.date,time:b.time,service:s.name,fee:s.fee,paid:0,status:'Confirmed',note:'',refund:''})}
 else if(name=='wait'){is('Patient','Reception');db.wait.push({patient:u.role=='Patient'?u.name:text(b.patient),doctor:+b.doctor,date:text(b.date)})}
 else if(name=='cancel'){is('Patient','Reception','Admin');own();from('Confirmed');a.status='Cancelled';if(a.paid)a.refund='Refund pending'}
 else if(name=='move'){is('Patient','Reception','Admin');own();from('Confirmed');slot(a.doctor,b.date,b.time);a.date=b.date;a.time=b.time}
 else if(name=='checkin'){is('Reception','Admin');own();from('Confirmed');if(a.date!=today())fail('Check-in is only on the appointment day');a.status='Checked-in';a.queue=1+Math.max(0,...db.a.filter(x=>x.date==a.date).map(x=>x.queue||0))}
 else if(name=='pay'){is('Reception','Admin');own();if(!live(a))fail('This appointment is '+a.status);a.paid=a.fee}
 else if(name=='start'){is('Doctor');own();from('Checked-in');if(db.a.some(x=>x.doctor==u.id&&x.status=='In Progress'))fail('Complete the current visit first');a.status='In Progress'}
 else if(name=='complete'){is('Doctor');own();from('In Progress');a.note=String(b.note||'').slice(0,500);a.status='Completed'}
 else if(name=='noshow'){is('Doctor','Admin');own();from('Confirmed');if(a.date>today())fail('This visit is in the future');a.status='No-show'}
 else if(name=='refund'){is('Admin');own();if(a.refund!='Refund pending')fail('No refund is pending');a.refund='Refunded'}
 else if(name=='staff'){is('Admin');if(!['Doctor','Reception','Manager','Admin'].includes(b.role))fail('Choose a role');addUser(b,b.role)}
 else if(name=='service'){is('Admin');const fee=+b.fee;if(!(fee>0))fail('Enter a fee above 0');db.svc.push({name:text(b.name),fee})}
 else if(name=='password'){if(!check(String(b.old),u.pass))fail('Current password is wrong');if(String(b.password||'').length<8)fail('Password needs 8 characters or more');u.pass=hash(b.password)}
 else fail('Unknown action',404);
 db.log.push(new Date().toISOString().slice(0,16).replace('T',' ')+' · '+u.name+' · '+name+(a?' · CP-'+a.id:''));save()}
const STATIC={'/':['index.html','text/html'],'/manifest.json':['manifest.json','application/json'],'/icon.svg':['icon.svg','image/svg+xml']};
http.createServer((req,res)=>{
 const send=(c,o,h={})=>{res.writeHead(c,{'Content-Type':'application/json',...h});res.end(JSON.stringify(o))};
 const f=STATIC[req.url];if(req.method=='GET'&&f){res.writeHead(200,{'Content-Type':f[1]+'; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'public',f[0])))}
 let raw='';req.on('data',d=>{raw+=d;if(raw.length>1e4)req.destroy()});
 req.on('end',()=>{try{
  const sid=/sid=(\w+)/.exec(req.headers.cookie||'')?.[1],s=sessions.get(sid),u=s&&s.exp>Date.now()&&db.users.find(x=>x.id==s.id);
  if(req.method=='GET'&&req.url=='/api/state')return u?send(200,state(u)):send(401,{error:'Sign in'});
  if(req.method!='POST'||!req.url.startsWith('/api/')||!/json/.test(req.headers['content-type']))return send(404,{error:'Not found'});
  const name=req.url.slice(5),b=JSON.parse(raw||'{}');
  const cookie=(v,age)=>({'Set-Cookie':`sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`+(req.headers['x-forwarded-proto']=='https'?'; Secure':'')});
  if(name=='login'||name=='register'){
   const key=String(b.email).toLowerCase(),n=fails.get(key)||{c:0,t:0};if(n.c>=5&&Date.now()-n.t<9e5)fail('Too many tries. Wait 15 minutes.',429);
   let who;if(name=='register'){who=addUser(b,'Patient');save()}else{who=db.users.find(x=>x.email==key);if(!who||!check(String(b.password),who.pass)){fails.set(key,{c:n.c+1,t:Date.now()});fail('Wrong email or password',401)}}
   fails.delete(key);const t=crypto.randomBytes(24).toString('hex');sessions.set(t,{id:who.id,exp:Date.now()+288e5});return send(200,{},cookie(t,28800))}
  if(name=='logout'){sessions.delete(sid);return send(200,{},cookie('',0))}
  if(!u)return send(401,{error:'Sign in'});act(u,name,b);send(200,state(u));
 }catch(e){send(e.code||500,{error:e.code?e.message:'Something went wrong'})}})
}).listen(process.env.PORT||3000,process.env.HOST||(process.env.PORT?'0.0.0.0':'127.0.0.1'),()=>console.log('CarePoint is running on http://localhost:'+(process.env.PORT||3000)));
