const crypto=require('crypto'),bcrypt=require('bcryptjs'),mongoose=require('mongoose');
const {config,connect}=require('./config'),{User}=require('./models'),{email}=require('./domain');
(async()=>{
 const e=(process.env.PETCARE_ADMIN_EMAIL||'admin@petcare.example').trim().toLowerCase();
 const p=process.env.PETCARE_ADMIN_PASSWORD||crypto.randomBytes(18).toString('base64url');
 if(!email(e)||p.length<10||Buffer.byteLength(p)>72)throw Error('Invalid admin credentials');
 await connect(config());await User.init();
 if(await User.exists({email:e}))throw Error('Email already exists; choose another admin email');
 await User.create({name:'PetCare Administrator',email:e,passwordHash:await bcrypt.hash(p,12),role:'admin'});
 console.log('Admin created: '+e);
 if(!process.env.PETCARE_ADMIN_PASSWORD)console.log('One-time password (save privately; never screenshot): '+p);
})().catch(e=>{console.error('Admin creation failed:',e.message.startsWith('Email')?e.message:e.name);process.exitCode=1;}).finally(()=>mongoose.disconnect());
