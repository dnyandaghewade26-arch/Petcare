const species=['Dog','Cat','Rabbit'];
const sexes=['Male','Female'];
const statuses=['pending','approved','rejected','withdrawn','completed','cancelled'];
const photos=['golden','tabby','beagle','greycat','rabbit','rescue'];
const str=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max;
const email=v=>str(v,3,150)&&/^\S+@[^\s@]+\.[^\s@]+$/.test(v.trim())&&v.trim().split('@').length===2;
function petData(b){
 if(!b||!str(b.name,2,80)||!species.includes(b.species)||!sexes.includes(b.sex)||!str(b.breed,2,80)||!str(b.location,2,100)||!str(b.description,10,600)||!Number.isSafeInteger(b.ageMonths)||b.ageMonths<1||b.ageMonths>360||!photos.includes(b.photo))return null;
 return {name:b.name.trim(),species:b.species,sex:b.sex,breed:b.breed.trim(),location:b.location.trim(),description:b.description.trim(),ageMonths:b.ageMonths,photo:b.photo};
}
function transition(from,to,role){
 if(role==='adopter')return from==='pending'&&to==='withdrawn';
 if(role!=='admin')return false;
 return (from==='pending'&&['approved','rejected'].includes(to))||(from==='approved'&&['completed','cancelled'].includes(to));
}
const activeStatuses=['pending','approved','completed'];
module.exports={species,sexes,statuses,photos,str,email,petData,transition,activeStatuses};
