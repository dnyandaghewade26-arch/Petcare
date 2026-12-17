const test=require('node:test'),a=require('node:assert/strict'),jwt=require('jsonwebtoken'),bcrypt=require('bcryptjs');
const {createApp}=require('./server');
const {User,Pet,Adoption}=require('./models');
const secret='test-only-secret-with-more-than-32-characters';
const c={JWT_SECRET:secret,origins:['https://demo.example']};
const adopter={_id:'abcdefabcdefabcdefabcdef',name:'Demo Adopter',email:'demo@example.com',role:'adopter'};
const admin={_id:'111111111111111111111111',name:'Admin',email:'admin@example.com',role:'admin'};
const pet={_id:'222222222222222222222222',name:'Milo',active:true,species:'Dog'};
const adoption={_id:'333333333333333333333333',adopter:adopter._id,pet:pet._id,status:'pending'};
const sign=u=>'Bearer '+jwt.sign({sub:u._id},secret,{issuer:'petcare',algorithm:'HS256',expiresIn:'1h'});
test('HTTP guards, ownership and admin approval with in-memory model doubles',async()=>{
 let lastQuery,lastUpdate,newUser;
 const models={
  User:{findById:async id=>id===adopter._id?adopter:admin,
   create:async data=>{newUser=data;return {...data,_id:adopter._id};},
   findOne:()=>({select:async()=>({...adopter,passwordHash:await bcrypt.hash('test-password-only',4)})})},
  Pet:{exists:async()=>true,findOne:async()=>pet},
  Adoption:{findOne:async q=>{lastQuery=q;return q.adopter&&q.adopter!==adopter._id?null:adoption;},
   exists:async()=>false,
   create:async x=>({...x,_id:adoption._id}),
   findOneAndUpdate:async(q,update)=>{lastQuery=q;lastUpdate=update;return {...adoption,...update.$set};}}
 };
 const server=createApp(c,models).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const base='http://127.0.0.1:'+server.address().port;
 const req=(path,method='GET',user,body)=>fetch(base+path,{method,headers:{...(user?{Authorization:sign(user)}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 try{
  a.equal((await req('/api/adoptions')).status,401);
  a.equal((await req('/api/admin/stats','GET',adopter)).status,403);
  a.equal((await req('/api/auth/me','GET',adopter)).status,200);
  a.equal((await req('/api/pets?species=invalid')).status,400);
  a.equal((await req('/api/pets?','POST',adopter,{})).status,403);
  a.equal((await req('/api/adoptions','POST',adopter,{petId:'bad',message:'short'})).status,400);
  a.equal((await req('/api/adoptions','POST',adopter,{petId:pet._id,message:'A calm and loving home'})).status,201);
  a.equal((await req('/api/adoptions/'+adoption._id+'/status','PATCH',adopter,{status:'approved'})).status,409);
  a.equal(String(lastQuery.adopter),adopter._id);
  a.equal((await req('/api/adoptions/'+adoption._id+'/status','PATCH',admin,{status:'approved'})).status,200);
  a.equal(lastUpdate.$set.placementKey,pet._id);
  a.equal((await req('/api/adoptions/'+adoption._id+'/status','PATCH',adopter,{status:'withdrawn'})).status,200);
  a.equal(lastUpdate.$unset.requestKey,1);
  const registration=await req('/api/auth/register','POST',null,{name:'Demo',email:'demo@example.com',password:'test-password-only',role:'admin'});
  a.equal(registration.status,201);const data=await registration.json();a.equal(data.user.role,'adopter');a.equal(newUser.role,'adopter');a.equal(await bcrypt.compare('test-password-only',newUser.passwordHash),true);a.equal('passwordHash' in data.user,false);
  a.equal((await req('/api/auth/login','POST',null,{email:'demo@example.com',password:'wrong'})).status,401);
  a.equal((await req('/api/auth/login','POST',null,{email:'demo@example.com',password:'test-password-only'})).status,200);
  const denied=await fetch(base+'/api/pets',{headers:{Origin:'https://untrusted.example'}});a.equal(denied.status,403);
  const pre=await fetch(base+'/api/adoptions',{method:'OPTIONS',headers:{Origin:'https://demo.example'}});a.equal(pre.status,204);a.equal(pre.headers.get('access-control-allow-origin'),'https://demo.example');
 }finally{await new Promise(r=>server.close(r));}
});
test('Mongoose schema validation and unique adoption indexes',async()=>{
 const u=new User({name:'Demo',email:'demo@example.com',passwordHash:'hash',role:'superadmin'});await a.rejects(u.validate());
 const p=new Pet({name:'Demo',species:'Bird',sex:'Male',breed:'Demo',ageMonths:12,location:'Pune',description:'Sample pet details',photo:'golden'});await a.rejects(p.validate());
 const indexes=Adoption.schema.indexes();for(const key of ['requestKey','placementKey'])a.ok(indexes.some(([fields,opts])=>fields[key]===1&&opts.unique&&opts.sparse));
});
