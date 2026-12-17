const mongoose=require('mongoose');
const {config,connect}=require('./config'),{Pet}=require('./models');
const demo=[
 ['golden','Milo','Dog','Male','Golden Retriever',36,'Pune','A friendly, gentle companion who enjoys company, walks and quiet afternoons.'],
 ['tabby','Ginger','Cat','Female','Domestic Shorthair',18,'Pimpri','A curious and affectionate orange tabby who loves sunny corners.'],
 ['beagle','Buddy','Dog','Male','Beagle',24,'Akurdi','An energetic, playful dog looking for a home with time for regular exercise.'],
 ['greycat','Luna','Cat','Female','Domestic Shorthair',30,'Chinchwad','A calm grey-and-white cat who enjoys a peaceful indoor space.'],
 ['rabbit','Clover','Rabbit','Female','Mixed Rabbit',12,'Pune','A small rabbit who needs a spacious enclosure, fresh hay and attentive daily care.'],
 ['rescue','Oreo','Dog','Male','Mixed Breed',48,'Wakad','A sweet, loyal rescue dog who enjoys gentle attention and outdoor time.']
];
(async()=>{await connect(config());await Pet.init();for(const [photo,name,species,sex,breed,ageMonths,location,description] of demo)await Pet.updateOne({demoKey:photo},{$setOnInsert:{name,species,sex,breed,ageMonths,location,description,photo,active:true}},{upsert:true});console.log('Ready: six illustrative pet profiles. These are fictional demonstration listings.');})().catch(e=>{console.error('Seed failed:',e.name);process.exitCode=1;}).finally(()=>mongoose.disconnect());
