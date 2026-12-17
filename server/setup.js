const fs=require('fs'),path=require('path'),crypto=require('crypto');
const file=path.join(__dirname,'.env');
if(fs.existsSync(file)){console.log('server/.env already exists; unchanged.');process.exit(0);}
fs.writeFileSync(file,'MONGO_URI=\nDB_NAME=petcare\nJWT_SECRET='+crypto.randomBytes(48).toString('hex')+'\nFRONTEND_URL=http://localhost:3000,http://127.0.0.1:3000\nPORT=5009\n',{mode:0o600,flag:'wx'});
console.log('Created server/.env. Paste YOUR OWN Atlas connection string privately into MONGO_URI.');
