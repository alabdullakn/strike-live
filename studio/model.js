// Estimate contact only from earlier confirmed shots with the same club.
// Speed units must match. Distance is intentionally excluded to avoid dependence on course conditions.
function strikeEstimate(history, shot){
  function features(s){
    const smash=Number(s.ball)/Number(s.speed);
    if(!(s.speed>0&&s.ball>0&&s.spin>0&&smash>=.3&&smash<=1.7))return null;
    return [smash,Number(s.speed),Number(s.spin)];
  }
  const rows=history.filter(r=>r.club===shot.club&&r.id<shot.id&&r.strike)
    .map(r=>({id:r.id,label:r.strike,x:features(r)})).filter(r=>r.x)
    .sort((a,b)=>a.id-b.id).slice(-250);
  const count=rows.length;
  if(count<30)return {message:count+'/30 earlier labelled shots with spin and both speeds for '+shot.club+'.'};
  const common=items=>{
    const totals={};
    for(const item of items)totals[item.label]=(totals[item.label]||0)+1;
    return Object.entries(totals).sort((a,b)=>b[1]-a[1])[0];
  };
  function predict(train,x){
    const scale=x.map((_,i)=>{
      const mean=train.reduce((a,r)=>a+r.x[i],0)/train.length;
      const variance=train.reduce((a,r)=>a+(r.x[i]-mean)**2,0)/train.length;
      return Math.max(Math.sqrt(variance),[.015,2,150][i]);
    });
    const near=train.map(r=>({label:r.label,d:x.reduce((a,v,i)=>a+((v-r.x[i])/scale[i])**2,0)}))
      .sort((a,b)=>a.d-b.d).slice(0,5);
    const [label,votes]=common(near);
    return {label,votes,far:near[4].d>9};
  }
  // Walk forward in time, training on earlier shots only for each evaluation.
  const n=Math.min(50,Math.floor(count/3));
  let wins=0,base=0;
  for(let i=count-n;i<count;i++){
    const prior=rows.slice(0,i);
    if(predict(prior,rows[i].x).label===rows[i].label)wins++;
    if(common(prior)[0]===rows[i].label)base++;
  }
  const score='Recent check · model '+wins+'/'+n+' correct, most common strike '+base+'/'+n+'. ';
  if(wins<=base||wins/n<.65)return {message:score+'No reliable advantage yet.'};
  const x=features(shot);
  if(!x)return {message:score+'Save valid spin and both speeds to test this shot.'};
  const guess=predict(rows,x);
  if(guess.votes<4||guess.far)return {message:score+'No close match.'};
  return {guess:guess.label,message:score+'Estimate only. Confirm with impact tape.'};
}
