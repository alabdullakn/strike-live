const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const predict=vm.runInNewContext(fs.readFileSync('studio/model.js','utf8')+';strikeEstimate');
const shot={id:41,club:'7i',speed:130,spin:4000,ball:175};
const rows=Array.from({length:40},(_,id)=>({...shot,id,strike:id%2?'Centre':'Heel',ball:id%2?175:135}));
assert.equal(predict(rows,shot).guess,'Centre');
assert.equal(predict(rows,{...shot,ball:135}).guess,'Heel');
for(const change of [{club:'5i'},{spin:''},{id:12},{speed:500},{ball:0},{spin:18000}]){
  assert.equal(predict(rows,{...shot,...change}).guess,undefined);
}
assert.equal(predict(rows.map(r=>({...r,strike:'Heel'})),shot).guess,undefined);
console.log('Strike estimate checks passed');
