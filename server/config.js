require('dotenv').config();
const mongoose=require('mongoose');
function config() {
 const {MONGO_URI,DB_NAME='petcare',JWT_SECRET,FRONTEND_URL='http://localhost:3000,http://127.0.0.1:3000',PORT='5009'}=process.env;
 if(!MONGO_URI||!JWT_SECRET||JWT_SECRET.length<32)throw Error('Set MONGO_URI and strong JWT_SECRET in server/.env');
 if(!/^petcare(?:_[a-z0-9]+)?$/.test(DB_NAME))throw Error('Use petcare or petcare_test as database name');
 const origins=FRONTEND_URL.split(',').map(s=>s.trim()).filter(Boolean).map(s=>{
  const u=new URL(s);if((u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))||u.pathname!=='/'||u.search||u.hash||u.username||u.password)throw Error('Specify exact HTTPS or localhost origins');return u.origin;
 });
 const port=Number(PORT);if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
 return {MONGO_URI,DB_NAME,JWT_SECRET,origins,PORT:port};
}
async function connect(c){await mongoose.connect(c.MONGO_URI,{dbName:c.DB_NAME,serverSelectionTimeoutMS:12000});}
module.exports={config,connect};
