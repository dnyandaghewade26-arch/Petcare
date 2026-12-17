const express=require('express'), mongoose=require('mongoose'), bcrypt=require('bcryptjs'), jwt=require('jsonwebtoken');
const {rateLimit}=require('express-rate-limit');
const {config,connect}=require('./config');
const defaultModels=require('./models');
const {species,statuses,str,email,petData,transition}=require('./domain');
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const fail=(res,status,error)=>res.status(status).json({error});
const id=v=>typeof v==='string'&&/^[a-f\d]{24}$/i.test(v);
const userView=u=>({id:u._id,name:u.name,email:u.email,role:u.role});
function createApp(c,{User,Pet,Adoption}=defaultModels){
 const app=express();app.disable('x-powered-by');
 if(process.env.RENDER)app.set('trust proxy',1);
 app.use((req,res,next)=>{
  res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});
  const o=req.headers.origin;
  if(o&&!c.origins.includes(o))return fail(res,403,'Origin not allowed');
  if(o){res.set('Access-Control-Allow-Origin',o);res.vary('Origin');}
  res.set('Access-Control-Allow-Headers','Content-Type, Authorization');
  res.set('Access-Control-Allow-Methods','GET, POST, PATCH, DELETE, OPTIONS');
  if(req.method==='OPTIONS')return res.sendStatus(204);next();
 });
 app.use(express.json({limit:'32kb'}));
 app.use('/api/auth',rateLimit({windowMs:15*60*1000,limit:100,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many sign-in attempts'}}));
 const auth=wrap(async(req,res,next)=>{
  const h=req.headers.authorization||'';if(!h.startsWith('Bearer '))return fail(res,401,'Sign in required');
  let claims;try{claims=jwt.verify(h.slice(7),c.JWT_SECRET,{algorithms:['HS256'],issuer:'petcare'});}catch{return fail(res,401,'Invalid or expired session');}
  if(!id(claims.sub))return fail(res,401,'Invalid session');
  req.user=await User.findById(claims.sub);if(!req.user)return fail(res,401,'Account not found');next();
 });
 const admin=(req,res,next)=>req.user.role==='admin'?next():fail(res,403,'Admin access required');
 const adopter=(req,res,next)=>req.user.role==='adopter'?next():fail(res,403,'Adopter access required');
 const token=u=>jwt.sign({sub:String(u._id)},c.JWT_SECRET,{issuer:'petcare',algorithm:'HS256',expiresIn:'2h'});
 app.get(['/','/api/health'],(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({status:'PetCare API',connected:mongoose.connection.readyState===1}));
 app.post('/api/auth/register',wrap(async(req,res)=>{
  const {name,email:e,password}=req.body||{};
  if(!str(name,2,80)||!email(e)||typeof password!=='string'||password.length<10||Buffer.byteLength(password)>72)return fail(res,400,'Name, valid email and password (at least 10 characters, at most 72 bytes) required');
  const u=await User.create({name:name.trim(),email:e.trim().toLowerCase(),passwordHash:await bcrypt.hash(password,12),role:'adopter'});
  res.status(201).json({user:userView(u),token:token(u)});
 }));
 app.post('/api/auth/login',wrap(async(req,res)=>{
  const {email:e,password}=req.body||{};
  if(!email(e)||typeof password!=='string'||Buffer.byteLength(password)>72)return fail(res,401,'Invalid email or password');
  const u=await User.findOne({email:e.trim().toLowerCase()}).select('+passwordHash');
  if(!u||!await bcrypt.compare(password,u.passwordHash))return fail(res,401,'Invalid email or password');
  res.json({user:userView(u),token:token(u)});
 }));
 app.get('/api/auth/me',auth,(req,res)=>res.json({user:userView(req.user)}));
 app.get('/api/pets',wrap(async(req,res)=>{
  const {species:s,q}=req.query;if(s!==undefined&&!species.includes(s))return fail(res,400,'Invalid species');
  if(q!==undefined&&!str(q,0,100))return fail(res,400,'Invalid search');
  const query={active:true};if(s)query.species=s;
  if(q?.trim()){const escaped=q.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');query.$or=['name','breed','location'].map(k=>({[k]:{$regex:escaped,$options:'i'}}));}
  const placed=await Adoption.distinct('pet',{status:{$in:['approved','completed']}});query._id={$nin:placed};
  res.json(await Pet.find(query).sort({createdAt:-1,_id:1}).limit(100));
 }));
 app.get('/api/admin/pets',auth,admin,wrap(async(req,res)=>{
  const [pets,placed]=await Promise.all([Pet.find().sort({createdAt:-1}).limit(200),Adoption.distinct('pet',{status:{$in:['approved','completed']}})]);
  const keys=new Set(placed.map(String));res.json(pets.map(p=>({...p.toObject(),placed:keys.has(String(p._id))})));
 }));
 app.post('/api/pets',auth,admin,wrap(async(req,res)=>{
  const data=petData(req.body);if(!data)return fail(res,400,'Invalid pet details');
  if(typeof req.body.active==='boolean')data.active=req.body.active;
  res.status(201).json(await Pet.create(data));
 }));
 app.patch('/api/pets/:id',auth,admin,wrap(async(req,res)=>{
  if(!id(req.params.id))return fail(res,400,'Invalid pet ID');
  const data=petData(req.body);if(!data)return fail(res,400,'Invalid pet details');
  if(typeof req.body.active==='boolean')data.active=req.body.active;
  const p=await Pet.findByIdAndUpdate(req.params.id,{$set:data},{new:true,runValidators:true});if(!p)return fail(res,404,'Pet not found');res.json(p);
 }));
 app.delete('/api/pets/:id',auth,admin,wrap(async(req,res)=>{
  if(!id(req.params.id))return fail(res,400,'Invalid pet ID');
  const p=await Pet.findByIdAndUpdate(req.params.id,{$set:{active:false}},{new:true});if(!p)return fail(res,404,'Pet not found');res.json({message:'Pet archived'});
 }));
 app.post('/api/adoptions',auth,adopter,wrap(async(req,res)=>{
  const {petId,message}=req.body||{};
  if(!id(petId)||!str(message,10,600))return fail(res,400,'Select a pet and enter a message (10–600 characters)');
  const p=await Pet.findOne({_id:petId,active:true});if(!p)return fail(res,404,'Pet unavailable');
  if(await Adoption.exists({pet:p._id,status:{$in:['approved','completed']}}))return fail(res,409,'Pet already reserved or adopted');
  const a=await Adoption.create({adopter:req.user._id,adopterName:req.user.name,pet:p._id,petName:p.name,message:message.trim(),requestKey:String(req.user._id)+':'+String(p._id),status:'pending'});
  res.status(201).json({id:a._id,petName:a.petName,message:a.message,status:a.status});
 }));
 app.get('/api/adoptions',auth,wrap(async(req,res)=>{
  const {status}=req.query;if(status!==undefined&&!statuses.includes(status))return fail(res,400,'Invalid status');
  const q=req.user.role==='admin'?{}:{adopter:req.user._id};if(status)q.status=status;
  res.json(await Adoption.find(q).sort({createdAt:-1}).limit(200));
 }));
 app.patch('/api/adoptions/:id/status',auth,wrap(async(req,res)=>{
  if(!id(req.params.id))return fail(res,400,'Invalid request ID');
  const q={_id:req.params.id};if(req.user.role!=='admin')q.adopter=req.user._id;
  const a=await Adoption.findOne(q);if(!a)return fail(res,404,'Request not found');
  const to=req.body?.status;if(!transition(a.status,to,req.user.role))return fail(res,409,'Status transition not allowed');
  const update={$set:{status:to}};
  if(to==='approved'){
   if(!await Pet.exists({_id:a.pet,active:true}))return fail(res,409,'Pet is archived');
   update.$set.placementKey=String(a.pet);
  }
  if(['withdrawn','rejected','cancelled'].includes(to))update.$unset={requestKey:1,placementKey:1};
  const result=await Adoption.findOneAndUpdate({...q,status:a.status},update,{new:true,runValidators:true});if(!result)return fail(res,409,'Request changed, refresh and retry');
  res.json(result);
 }));
 app.get('/api/admin/stats',auth,admin,wrap(async(req,res)=>{
  const [adopters,pets,groups]=await Promise.all([User.countDocuments({role:'adopter'}),Pet.countDocuments({active:true}),Adoption.aggregate([{$group:{_id:'$status',count:{$sum:1}}}])]);
  const counts=Object.fromEntries(statuses.map(s=>[s,0]));groups.forEach(g=>counts[g._id]=g.count);res.json({adopters,pets,counts});
 }));
 app.get('/api/admin/adopters',auth,admin,wrap(async(req,res)=>res.json(await User.find({role:'adopter'}).select('name email createdAt').sort({createdAt:-1}).limit(200))));
 app.use((req,res)=>fail(res,404,'Route not found'));
 app.use((err,req,res,next)=>{
  if(err.code===11000)return fail(res,409,req.path.includes('/adoptions')?'Duplicate request or this pet already has an approved placement':'Record already exists');
  if(err.name==='ValidationError'||err.type==='entity.parse.failed')return fail(res,400,'Invalid request data');
  if(err.type==='entity.too.large')return fail(res,413,'Request too large');
  console.error('API error:',err.name);return fail(res,500,'Unexpected server error');
 });
 return app;
}
async function start(){const c=config();await connect(c);await Promise.all(Object.values(defaultModels).map(m=>m.init()));createApp(c).listen(c.PORT,'0.0.0.0',()=>console.log('MongoDB connected: '+c.DB_NAME+'\nPetCare API listening on port '+c.PORT));}
if(require.main===module)start().catch(e=>{console.error('Startup failed: '+e.name+'. Check server/.env, Atlas credentials and IP access.');process.exit(1);});
module.exports={createApp};
