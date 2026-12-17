'use strict';
const $=id=>document.getElementById(id);
const board=document.querySelector('canvas'),ctx=board.getContext('2d');
const surface=document.createElement('canvas'),g=surface.getContext('2d',{willReadFrequently:true});
const fields=$('labels').elements;
const clubs=['Driver','3W','5W','Hybrid','4i','5i','6i','7i','8i','9i','PW','GW','SW','LW'];
for(const menu of [$('club'),fields.club]){
  clubs.forEach(c=>menu.add(new Option(c,c)));
  menu.value='7i';
}
let db,shots=[],current=null,index=0,mode='',screenStream,snapshotURL,playing=0;
let stream,session=0,ring=[],pending,ball,reference,still=0,changed=0,armed=false,lastTrigger=-Infinity;
let toast;
function notify(text){
  $('notice').textContent=text;
  clearTimeout(toast);toast=setTimeout(()=>$('notice').textContent='',5000);
}
function storageError(){notify('Storage unavailable or full. Export important shots before closing.')}
let open;
try{open=indexedDB.open('strike-studio',1)}catch{storageError()}
if(open){
open.onupgradeneeded=()=>open.result.createObjectStore('shots',{keyPath:'id'});
open.onerror=storageError;
open.onsuccess=()=>{
  db=open.result;
  const cursor=db.transaction('shots').objectStore('shots').openCursor(null,'prev');
  cursor.onsuccess=()=>{
    const c=cursor.result;
    if(c){shots.push(metadata(c.value));c.continue()}
    else library();
  };
};
}
function metadata(s){
  const {frames,snapshot,...data}=s;
  return {...data,hasImage:!!snapshot};
}
function persist(s,onSaved){
  if(s.demo)return;
  if(!db){storageError();return}
  const tx=db.transaction('shots','readwrite');
  tx.objectStore('shots').put(s);
  tx.onabort=storageError;
  tx.oncomplete=()=>{
    shots=[metadata(s),...shots.filter(r=>r.id!==s.id)].sort((a,b)=>b.id-a.id);
    library();onSaved?.();
  };
}
function getShot(id,fn){
  const request=db.transaction('shots').objectStore('shots').get(id);
  request.onsuccess=()=>{if(request.result)fn(request.result)};
}
function library(){
  $('list').replaceChildren();
  for(const s of shots){
    const row=document.createElement('div'),btn=document.createElement('button'),del=document.createElement('button');
    btn.textContent=s.club+' · '+new Date(s.id).toLocaleString()+(s.hasImage?' · GSPro':'');
    btn.onclick=()=>getShot(s.id,review);
    del.textContent='×';del.setAttribute('aria-label','Delete '+btn.textContent);
    del.onclick=()=>{
      if(!confirm('Delete this clip, snapshot and labels?'))return;
      const tx=db.transaction('shots','readwrite');
      tx.objectStore('shots').delete(s.id);
      tx.oncomplete=()=>{
        if(current?.id===s.id)exitReview();
        shots=shots.filter(r=>r.id!==s.id);library();
      };
      tx.onabort=storageError;
    };
    row.append(btn,del);$('list').append(row);
  }
  const club=$('club').value,group=shots.filter(s=>s.club===club);
  const carries=group.filter(s=>Number(s.carry)>0).map(s=>+s.carry);
  const labels=group.filter(s=>s.strike).slice(0,10);
  const count=k=>labels.filter(s=>s.strike===k).length;
  $('summary').textContent=shots.length?group.length+' shots with '+club+(carries.length?' · '+(carries.reduce((a,b)=>a+b,0)/carries.length).toFixed(1)+' m average carry':''):'Saved swings will appear here.';
  $('coach').textContent=labels.length<3?'Label three or more strikes with '+club+' to see your contact pattern. Use impact tape or spray to confirm the mark.':
    count('Centre')+' centre, '+count('Toe')+' toe and '+count('Heel')+' heel in your last '+labels.length+' labelled '+club+' shots. '+
    (count('Centre')>=labels.length*.7?'Repeat the same setup with five full swings.':'Hit five half swings with face tape. Aim for three centre strikes before increasing speed.');
}
$('club').onchange=library;
library();
function download(blob,name){
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
$('export').onclick=()=>{
  if(!shots.length)return notify('Save a shot first.');
  const rows=['time_utc,club,strike,carry_m,spin_rpm,ball_kmh,club_kmh,projected_slope_deg,trace_points,trigger'];
  for(const s of shots)rows.push([new Date(s.id).toISOString(),s.club,s.strike,s.carry,s.spin,s.ball,s.speed,s.angle,Object.keys(s.points).length,s.trigger].join(','));
  download(new Blob([rows.join('\n')],{type:'text/csv'}),'strike-shots.csv');
};
function unlink(){
  screenStream?.getTracks().forEach(t=>t.stop());screenStream=null;
  $('share').textContent='Link GSPro window';
}
$('share').onclick=async()=>{
  if(screenStream)return unlink();
  try{
    const selected=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'window'},audio:false});
    const track=selected.getVideoTracks()[0];
    if(track.getSettings().displaySurface!=='window'){
      selected.getTracks().forEach(t=>t.stop());return notify('Choose just the GSPro window under Window.');
    }
    screenStream=selected;track.onended=unlink;$('share').textContent='Unlink GSPro';
  }catch{notify('Window sharing unavailable or cancelled. You can enter numbers by hand.')}
};
async function snapshot(id,source){
  if(!source||source!==screenStream)return;
  try{
    const frame=await new ImageCapture(source.getVideoTracks()[0]).grabFrame();
    const c=document.createElement('canvas');c.width=frame.width;c.height=frame.height;
    c.getContext('2d').drawImage(frame,0,0);frame.close();
    const image=await encode(c);
    if(source!==screenStream)return;
    getShot(id,stored=>{
      const s=current?.id===id?current:stored;
      s.snapshot=image;persist(s);if(s===current)showImage();
    });
  }catch{notify('Snapshot failed. Enter the results by hand.')}
}
function showImage(){
  if(snapshotURL)URL.revokeObjectURL(snapshotURL);
  $('screenLink').hidden=!current.snapshot;
  $('linkState').textContent=current.snapshot?'Check the shot and units before entering values. Click to enlarge.':'Enter confirmed values only. Leave unavailable readings blank.';
  if(current.snapshot)$('screenLink').href=$('screen').src=snapshotURL=URL.createObjectURL(current.snapshot);
}
function encode(c){return new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.87))}
function position(e){
  const r=board.getBoundingClientRect();
  return [Math.round((e.clientX-r.left)*board.width/r.width),Math.round((e.clientY-r.top)*board.height/r.height)];
}
function circle(x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();
}
function patch(x,y){
  const p=g.getImageData(x-7,y-7,14,14).data;
  let sum=0;for(let i=0;i<p.length;i+=4)sum+=p[i]+p[i+1]+p[i+2];
  return sum/(14*14*3);
}
function detect(value,t){
  if(pending||t-lastTrigger<3000)return;
  const diff=Math.abs(value-reference);
  if(diff<18){
    changed=0;
    if(!still)still=t;
    if(t-still>700){armed=true;$('instruction').textContent='Ready · watching for ball movement';}
  }else{
    still=0;
    if(armed&&diff>32){
      if(!changed)changed=t;
      if(t-changed>=45)trigger(changed,'motion');
    }else changed=0;
  }
}
function trigger(t,kind){
  if(pending||!ring.length)return;
  const id=Date.now();
  pending={id,club:$('club').value,trigger:kind,t,points:{},width:surface.width,height:surface.height};
  const source=screenStream;
  if(source)setTimeout(()=>snapshot(id,source),10000);
  lastTrigger=t;armed=false;still=changed=0;
  $('instruction').textContent='Recording follow-through…';
}
async function finish(){
  const shot=pending;pending=null;
  const selected=ring.filter(f=>f.t>=shot.t-1700&&f.t<=shot.t+500);
  shot.frames=(await Promise.all(selected.map(async f=>({t:f.t-shot.t,blob:await f.blob})))).filter(f=>f.blob);
  if(!shot.frames.length)return notify('No usable frames. Try a lower camera resolution.');
  shot.impact=shot.frames.findIndex(f=>f.t>=0);
  if(shot.impact<0)shot.impact=shot.frames.length-1;
  if(shot.frames.length<2)return notify('Wait for the camera buffer to fill before capturing.');
  persist(shot,()=>notify('Captured '+shot.frames.length+' frames. Open the newest shot to review.'));
  $('instruction').textContent=ball?'Replace the ball at the orange circle to rearm.':'Ready for another manual capture.';
}
function stop(){
  session++;
  if(pending)finish();
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  ball=null;ring=[];armed=false;still=changed=0;lastTrigger=-Infinity;
  $('arm').disabled=$('manual').disabled=true;$('device').hidden=true;
  $('camera').textContent='Start camera';$('status').textContent='Camera off';
  $('instruction').textContent='Start the webcam or explore a simulated shot with Try demo.';
  if(!current){ctx.clearRect(0,0,board.width,board.height);$('intro').hidden=false;$('tag').textContent='Standby'}
}
async function start(id){
  exitReview();stop();
  const token=session;
  mode='';
  $('camera').textContent='Stop camera';
  try{
    if(!window.MediaStreamTrackProcessor)throw Error('Use desktop Edge or Chrome for camera capture.');
    let preferred;
    try{preferred=localStorage.getItem('strike.camera')}catch{}
    const source=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:id?{exact:id}:preferred?{ideal:preferred}:undefined,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:120}}});
    if(session!==token){source.getTracks().forEach(t=>t.stop());return}
    stream=source;
    const track=stream.getVideoTracks()[0],settings=track.getSettings();
    const devices=await navigator.mediaDevices.enumerateDevices();
    if(session!==token)return;
    $('device').replaceChildren(...devices.filter(d=>d.kind==='videoinput').map(d=>new Option(d.label,d.deviceId)));
    try{if(settings.deviceId)localStorage.setItem('strike.camera',settings.deviceId)}catch{}
    $('device').value=settings.deviceId;$('device').hidden=false;
    const reader=new MediaStreamTrackProcessor({track}).readable.getReader();
    $('intro').hidden=true;$('instruction').textContent='Place a ball on the mat, then set its position.';
    let before=performance.now(),n=0,lastDraw=0,encoding=0;
    while(session===token){
      const {value:f,done}=await reader.read();
      if(done||session!==token){f?.close();break}
      const t=f.timestamp/1000,now=performance.now();
      try{
        const w=Math.min(960,f.displayWidth),h=Math.round(w*f.displayHeight/f.displayWidth);
        if(surface.width!==w||surface.height!==h){
          surface.width=w;surface.height=h;ball=null;
        }
        g.drawImage(f,0,0,w,h);
      }finally{f.close()}
      if(encoding<5){
        encoding++;
        ring.push({t,blob:encode(surface).finally(()=>encoding--)});
        n++;
      }
      while(ring.length&&(ring[0].t<t-2400||ring.length>320))ring.shift();
      if(ball)detect(patch(...ball),t);
      if(pending&&t>=pending.t+500)finish();
      if(!current&&now-lastDraw>33){
        if(board.width!==surface.width||board.height!==surface.height){board.width=surface.width;board.height=surface.height}
        ctx.drawImage(surface,0,0);if(ball)circle(...ball,13,'#ff784f');
        $('arm').disabled=$('manual').disabled=false;
        $('tag').textContent=pending?'Saving…':armed?'Ready':'Live';
        lastDraw=now;
      }
      if(now-before>1500){
        $('status').textContent=(settings.frameRate?.toFixed(0)||'?')+' fps negotiated · '+Math.round(n*1000/(now-before))+' fps buffered';
        before=now;n=0;
      }
    }
    if(session===token)stop();
  }catch(e){if(token===session){stop();notify('Camera unavailable. '+e.message)}}
}
$('camera').onclick=()=>stream||$('camera').textContent==='Stop camera'?stop():start();
$('device').onchange=e=>start(e.target.value);
$('manual').onclick=()=>trigger(ring.at(-1)?.t,'manual');
$('arm').onclick=()=>{
  mode='ball';ball=null;armed=false;still=changed=0;
  $('instruction').textContent='Click the centre of the stationary ball with the club out of view.';
};
window.addEventListener('pagehide',()=>{stop();unlink()});
let revision=0;
function pause(){
  clearTimeout(playing);playing=0;$('play').textContent='Play ¼×';
}
function exitReview(){
  revision++;pause();current=null;mode='';
  $('record').hidden=$('review').hidden=true;$('live').hidden=false;
  if(!stream){ctx.clearRect(0,0,board.width,board.height);$('intro').hidden=false;$('tag').textContent='Standby'}
}
$('close').onclick=exitReview;
function showPrediction(){
  $('prediction').hidden=!!current.demo;
  const result=strikeEstimate(shots,current);
  $('estimate').textContent=(result.guess?'Possible '+result.guess.toLowerCase()+' contact. ':'')+result.message;
}
function review(s){
  pause();mode='';current=s;
  board.width=s.width;board.height=s.height;
  $('intro').hidden=$('live').hidden=true;$('review').hidden=$('record').hidden=false;
  $('seek').max=s.frames.length-1;
  for(const item of fields)if(item.name)item.value=s[item.name]??'';
  $('labels').querySelector('button').disabled=!!s.demo;
  $('prediction').open=false;
  showPrediction();showImage();calculate();draw(s.impact);
}
async function draw(i){
  const s=current,token=++revision;
  index=Math.max(0,Math.min(s.frames.length-1,i));$('seek').value=index;
  const frame=s.frames[index];
  const img=await createImageBitmap(frame.blob);
  if(token!==revision){img.close();return}
  ctx.drawImage(img,0,0);img.close();
  const points=Object.entries(s.points);
  if(points.length){
    ctx.beginPath();for(const [,p] of points)ctx.lineTo(...p);
    ctx.strokeStyle='#ff7748';ctx.lineWidth=3;ctx.stroke();
    for(const [key,p] of points)circle(...p,7,+key===index?'white':'#ff7748');
  }
  $('time').textContent=Math.round(frame.t-s.frames[s.impact].t)+' ms';
  $('timing').textContent=s.trigger==='import'?'Imported samples · video time, not guaranteed unique frames.':
    s.demo?'Simulated frames · 120 fps':s.trigger==='manual'?'Manual capture · check impact before tracing.':'Motion trigger · check impact before tracing.';
  $('tag').textContent=(s.demo?'Simulation':'Replay')+' · '+(index+1)+' / '+s.frames.length+(stream?' · camera active':'');
}
$('seek').oninput=e=>{pause();draw(+e.target.value)};
$('next').onclick=()=>{pause();draw(index+1)};
$('prev').onclick=()=>{pause();draw(index-1)};
$('play').onclick=()=>{
  if(playing)return pause();
  $('play').textContent='Pause';
  function step(i){
    const frames=current.frames;
    draw(i);
    if(i===frames.length-1)return pause();
    playing=setTimeout(()=>step(i+1),Math.max(8,(frames[i+1].t-frames[i].t)*4));
  }
  step(index===current.frames.length-1?0:index);
};
function calculate(){
  const s=current,pts=Object.values(s.points);
  s.angle=null;
  $('angle').textContent=pts.length+' points marked · minimum 3';
  if(pts.length<3)return;
  const dir=Math.sign(pts.at(-1)[0]-pts[0][0]);
  if(pts.some((p,i)=>i&&(p[0]-pts[i-1][0])*dir<=0)||Math.abs(pts.at(-1)[0]-pts[0][0])<s.width*.10){
    $('angle').textContent='Check the trace direction and horizontal span.';return;
  }
  const mean=k=>pts.reduce((sum,p)=>sum+p[k],0)/pts.length;
  const x=mean(0),y=mean(1);
  const slope=pts.reduce((sum,p)=>sum+(p[0]-x)*(p[1]-y),0)/pts.reduce((sum,p)=>sum+(p[0]-x)**2,0);
  const rms=Math.sqrt(pts.reduce((sum,p)=>sum+(p[1]-y-slope*(p[0]-x))**2,0)/pts.length);
  if(rms>s.height*.018){$('angle').textContent='Points too scattered. Check marker positions.';return}
  s.angle=+(Math.atan(-dir*slope)*180/Math.PI).toFixed(1);
  $('angle').textContent=(s.demo?'Simulation · ':'')+s.angle+'° average approach slope · '+pts.length+' points';
}
function update(){
  calculate();draw(index);persist(current);
}
$('impact').onclick=()=>{
  pause();current.impact=index;
  for(const i in current.points)if(+i>=index)delete current.points[i];
  update();
};
$('clear').onclick=()=>{mode='';current.points={};update()};
$('track').onclick=()=>{
  pause();mode='colour';notify('Click a bright, distinct clubhead marker before impact. This replaces the trace.');
};
board.onclick=e=>{
  const p=position(e);
  if(!current){
    if(mode==='ball'&&stream){
      ball=p;reference=patch(...ball);mode='';
      $('instruction').textContent='Hold still while the camera arms…';
    }
    return;
  }
  pause();
  if(index>=current.impact)return notify('Step back to a frame before impact.');
  if(mode==='colour'){mode='';follow(current,index,p);return}
  const last=current.points[index];
  if(last&&Math.hypot(last[0]-p[0],last[1]-p[1])<14)delete current.points[index];
  else if(!last&&Object.keys(current.points).length>=6)return notify('Clear a point first. Keep only the last six before impact.');
  else current.points[index]=p;
  update();
};
async function follow(s,seed,[x,y]){
  const c=document.createElement('canvas');c.width=s.width;c.height=s.height;
  const gc=c.getContext('2d',{willReadFrequently:true});
  async function load(i){
    const bmp=await createImageBitmap(s.frames[i].blob);
    gc.drawImage(bmp,0,0);bmp.close();
  }
  await load(seed);
  const [r,g,b]=gc.getImageData(x,y,1,1).data;
  if(Math.max(r,g,b)-Math.min(r,g,b)<55)return notify('Choose a more saturated colour or mark points manually.');
  const points={};
  for(let i=s.impact-1;i>=0&&s.frames[s.impact].t-s.frames[i].t<=150&&Object.keys(points).length<6;i--){
    await load(i);
    if(current!==s)return;
    const data=gc.getImageData(0,0,c.width,c.height).data;
    let sx=0,sy=0,n=0,sum=0;
    for(let k=0;k<data.length;k+=4){
      if((data[k]-r)**2+(data[k+1]-g)**2+(data[k+2]-b)**2>65**2)continue;
      const px=k/4%c.width,py=Math.floor(k/4/c.width);
      sx+=px;sy+=py;sum+=px*px+py*py;n++;
    }
    if(n>=8&&sum/n-(sx/n)**2-(sy/n)**2<(.04*c.width)**2)points[i]=[sx/n,sy/n];
  }
  if(Object.keys(points).length<3)return notify('Too few clear marker frames. Try manual points.');
  s.points=points;update();
}
$('labels').onsubmit=e=>{
  e.preventDefault();
  if(current.demo)return;
  Object.assign(current,Object.fromEntries(new FormData(e.target)));
  showPrediction();persist(current,()=>notify('Details updated.'));
};
$('download').onclick=async()=>{
  const s=current;
  if(!window.MediaRecorder||!MediaRecorder.isTypeSupported('video/webm'))return notify('Use desktop Chrome or Edge to save WebM.');
  const c=document.createElement('canvas');c.width=s.width;c.height=s.height;
  const stream=c.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
  rec.ondataavailable=e=>chunks.push(e.data);
  rec.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop());
    download(new Blob(chunks,{type:'video/webm'}),'strike-'+s.id+'-30fps-review.webm');
    $('download').disabled=false;
  };
  $('download').disabled=true;notify('Saving a 30 fps slow replay. Keep this tab visible.');
  rec.start();
  for(const f of s.frames){
    const bmp=await createImageBitmap(f.blob);
    c.getContext('2d').drawImage(bmp,0,0);bmp.close();
    await new Promise(resolve=>setTimeout(resolve,34));
  }
  rec.stop();
};
$('demo').onclick=async()=>{
  const c=document.createElement('canvas');c.width=960;c.height=540;
  const d=c.getContext('2d'),frames=[];
  for(let i=0;i<19;i++){
    const x=690+(i-12)*55,y=396+(i-12)*4;
    d.fillStyle='#14312e';d.fillRect(0,0,960,540);
    d.fillStyle='#32624a';d.fillRect(0,430,960,110);
    d.fillStyle='#bdd0c0';d.font='20px system-ui';d.fillText('Practice trace  /  synthetic frames',38,92);
    d.beginPath();d.moveTo(x,395);d.lineTo(540,-20);d.strokeStyle='#a4baba';d.lineWidth=10;d.stroke();
    d.fillStyle='#839797';d.fillRect(x-42,y-18,74,46);
    d.fillStyle='#ff4520';d.beginPath();d.arc(x,y,12,0,Math.PI*2);d.fill();
    d.fillStyle='#fff';d.beginPath();d.arc(742+Math.max(0,i-11)*76,410-Math.max(0,i-11)*18,20,0,Math.PI*2);d.fill();
    frames.push({t:(i-12)*1000/120,blob:await encode(c)});
  }
  review({demo:true,id:0,club:'7i',frames,width:960,height:540,impact:12,points:{}});
  const demo=current;
  await follow(demo,11,[635,392]);
  if(current===demo)draw(11);
};

// Sample a short interval from an existing recording. Each timestamp is a seek request,
// not evidence of a unique decoded camera frame.
const movie=$('movie'),trim=$('trim');
let importToken=0;
$('import').onclick=()=>$('file').click();
$('file').onchange=e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  $('extract').disabled=true;
  $('progress').textContent='';
  movie.src=URL.createObjectURL(file);
  trim.showModal();
};
movie.onloadedmetadata=()=>{
  $('extract').disabled=!Number.isFinite(movie.duration);
  if($('extract').disabled)$('progress').textContent='This file has no fixed duration. Export a standard MP4 first.';
};
movie.onerror=()=>{$('progress').textContent='Try a browser-compatible MP4 or WebM.'};
$('cancel').onclick=()=>trim.close();
trim.onclose=()=>{
  importToken++;movie.pause();URL.revokeObjectURL(movie.src);
  movie.removeAttribute('src');movie.load();movie.controls=true;
};
function seekVideo(t){
  return new Promise((resolve,reject)=>{
    if(movie.currentTime===t&&movie.readyState>=2&&!movie.seeking)return resolve();
    const timeout=setTimeout(()=>{movie.onseeked=null;reject(Error('Seek timed out'))},5000);
    movie.onseeked=()=>{clearTimeout(timeout);movie.onseeked=null;resolve()};
    movie.currentTime=t;
  });
}
$('extract').onclick=async()=>{
  const token=++importToken,when=movie.currentTime,rate=+$('fps').value;
  const c=document.createElement('canvas');
  const scale=Math.min(1,960/Math.max(movie.videoWidth,movie.videoHeight));
  c.width=Math.round(movie.videoWidth*scale);c.height=Math.round(movie.videoHeight*scale);
  const gc=c.getContext('2d'),frames=[];
  movie.pause();movie.controls=false;$('extract').disabled=true;
  try{
    for(let i=-Math.floor(.35*rate);i<=Math.floor(.15*rate);i++){
      const t=when+i/rate;
      if(t<0||t>movie.duration)continue;
      await seekVideo(t);
      if(token!==importToken)return;
      gc.drawImage(movie,0,0,c.width,c.height);
      const blob=await encode(c);
      if(token!==importToken)return;
      if(blob)frames.push({blob,t:i*1000/rate});
      $('progress').textContent='Preparing sample '+frames.length+'…';
    }
    const impact=frames.findIndex(f=>f.t>=0);
    if(impact<3)throw Error('Choose a moment with at least three earlier frames.');
    const s={id:Date.now(),club:$('club').value,frames,impact,points:{},trigger:'import',width:c.width,height:c.height};
    trim.close();review(s);persist(s);
  }catch(error){
    if(token!==importToken)return;
    $('progress').textContent=error.message;
    movie.controls=true;$('extract').disabled=false;
  }
};
