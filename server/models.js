const mongoose=require('mongoose');
const {species,sexes,statuses,photos}=require('./domain');
const {Schema}=mongoose;
const User=mongoose.model('User',new Schema({
 name:{type:String,required:true,trim:true,maxlength:80},
 email:{type:String,required:true,unique:true,lowercase:true,trim:true,maxlength:150},
 passwordHash:{type:String,required:true,select:false},
 role:{type:String,enum:['adopter','admin'],default:'adopter'}
},{timestamps:true}));
const Pet=mongoose.model('Pet',new Schema({
 name:{type:String,required:true,trim:true,maxlength:80},
 species:{type:String,required:true,enum:species},
 sex:{type:String,required:true,enum:sexes},
 breed:{type:String,required:true,maxlength:80},
 ageMonths:{type:Number,required:true,min:1,max:360,validate:Number.isSafeInteger},
 location:{type:String,required:true,maxlength:100},
 description:{type:String,required:true,maxlength:600},
 photo:{type:String,enum:photos,required:true},
 active:{type:Boolean,default:true},
 demoKey:{type:String,unique:true,sparse:true,select:false}
},{timestamps:true}));
const Adoption=mongoose.model('Adoption',new Schema({
 adopter:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},
 adopterName:{type:String,required:true},
 pet:{type:Schema.Types.ObjectId,ref:'Pet',required:true,index:true},
 petName:{type:String,required:true},
 message:{type:String,required:true,maxlength:600},
 status:{type:String,enum:statuses,default:'pending',index:true},
 requestKey:{type:String,unique:true,sparse:true,select:false},
 placementKey:{type:String,unique:true,sparse:true,select:false}
},{timestamps:true}));
module.exports={User,Pet,Adoption};
