const test=require('node:test'),a=require('node:assert/strict');
const {petData,transition,email}=require('./domain');
const pet={name:'Biscuit',species:'Dog',sex:'Male',breed:'Mixed breed',ageMonths:18,location:'Pune',description:'Friendly dog needing a home.',photo:'rescue'};
test('Pet validation keeps valid details and disregards untrusted fields',()=>{a.deepEqual(petData({...pet,role:'admin',active:false}),pet);});
test('Invalid species, sex, age, description, photo rejected',()=>{for(const change of [{species:'Lizard'},{sex:'unknown'},{ageMonths:-1},{ageMonths:1.5},{ageMonths:'18'},{description:'x'},{photo:'https://example.com'}])a.equal(petData({...pet,...change}),null);});
test('Email validation and normalization limits',()=>{a.equal(email('adopter@example.com'),true);a.equal(email('a@b@c.com'),false);a.equal(email('not-email'),false);});
test('Adopter may only withdraw own pending request (ownership handled by routes)',()=>{a.equal(transition('pending','withdrawn','adopter'),true);a.equal(transition('pending','approved','adopter'),false);a.equal(transition('approved','withdrawn','adopter'),false);});
test('Admin placement workflow',()=>{for(const [from,to] of [['pending','approved'],['pending','rejected'],['approved','completed'],['approved','cancelled']])a.equal(transition(from,to,'admin'),true);});
test('Terminal states and unsupported transitions denied',()=>{for(const from of ['completed','withdrawn','rejected','cancelled'])a.equal(transition(from,'approved','admin'),false);a.equal(transition('pending','completed','admin'),false);a.equal(transition('approved','rejected','admin'),false);a.equal(transition('pending','approved','unknown'),false);});
