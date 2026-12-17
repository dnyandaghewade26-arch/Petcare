const newman=require('newman');
const {POSTMAN_ADMIN_EMAIL,POSTMAN_ADMIN_PASSWORD,POSTMAN_BASE_URL='http://127.0.0.1:5009'}=process.env;
if(!POSTMAN_ADMIN_EMAIL||!POSTMAN_ADMIN_PASSWORD){console.error('Set POSTMAN_ADMIN_EMAIL and POSTMAN_ADMIN_PASSWORD privately in this terminal.');process.exit(1);}
newman.run({collection:require('../postman/PetCare.postman_collection.json'),envVar:[{key:'baseUrl',value:POSTMAN_BASE_URL},{key:'adminEmail',value:POSTMAN_ADMIN_EMAIL},{key:'adminPassword',value:POSTMAN_ADMIN_PASSWORD}],reporters:['cli'],reporter:{cli:{noConsole:true}}},(err,summary)=>{if(err||summary.run.failures.length)process.exitCode=1;});
