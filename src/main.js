import * as THREE from 'three';
/* ============ util ============ */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rp=n=>'Rp'+Math.round(n).toLocaleString('id-ID');
const lerpAngle=(a,b,t)=>a+((((b-a+Math.PI)%(Math.PI*2))+Math.PI*2)%(Math.PI*2)-Math.PI)*t;
const TOUCH=matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch',TOUCH);

/* ============ save & settings ============ */
const KEY='warnet-nusantara-v1',KEYS='warnet-nusantara-set';
const DEF={money:50000,day:1,rep:3.5,pcs:4,fan:0,fiber:0,deco:0,served:0};
let S={...DEF},hasSave=false,set={m:.5,s:.8,sens:1,hq:1};
try{const d=JSON.parse(localStorage.getItem(KEY));if(d){S={...DEF,...d};hasSave=true}}catch{}
try{set={...set,...JSON.parse(localStorage.getItem(KEYS))}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));hasSave=true}catch{}};
const saveSet=()=>{try{localStorage.setItem(KEYS,JSON.stringify(set))}catch{}};

const DAY=150;
const G={mode:'menu',t:0,closed:false,spawn:2,earned:0,served:0,lost:0,npcs:[],demo:[],hold:null,back:'#menu',dragMode:false};
let T=0;

/* ============ audio (WebAudio, tanpa file) ============ */
let AC;
const ac=()=>{if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch{}}if(AC&&AC.state==='suspended')AC.resume();return AC};
function tone(f,d=.15,type='sine',g=.2,when=0,bus='s'){
  if(!AC||set[bus]<=0)return;const t=AC.currentTime+when,o=AC.createOscillator(),n=AC.createGain();
  o.type=type;o.frequency.value=f;n.gain.setValueAtTime(g*set[bus],t);n.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(n).connect(AC.destination);o.start(t);o.stop(t+d+.05);
}
const sfx={click:()=>tone(660,.07,'triangle',.15),coin:()=>{tone(988,.1,'square',.08);tone(1319,.25,'square',.08,.09)},pick:()=>tone(520,.12,'triangle',.2),
  err:()=>tone(160,.25,'sawtooth',.1),door:()=>{tone(440,.3,'sine',.12);tone(330,.4,'sine',.12,.15)},up:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.15,i*.08))};
const SC=[261.6,293.7,349.2,392,466.2];let beat=0,mi=2;
setInterval(()=>{if(!AC||set.m<=0)return;beat++;
  if(beat%8===1)tone(98,1.8,'sine',.35,0,'m');
  if(beat%2===0){mi=clamp(mi+pick([-2,-1,0,1,2]),0,4);tone(SC[mi]*(beat%16<8?1:.75),.9,'triangle',.16,0,'m')}
  if(beat%4===3)tone(SC[mi]*2,.5,'sine',.07,.2,'m')},400);

/* ============ renderer & scene ============ */
const canvas=$('#c'),R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xf0a878,30,170);
const cam=new THREE.PerspectiveCamera(72,1,.05,400);cam.rotation.order='YXZ';
function resize(){R.setPixelRatio(set.hq?Math.min(devicePixelRatio,1.75):1);R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1.3?80:72;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

const M=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.85,...o});
const B=(w,h,d,m,x,y,z,p=scene)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
const solids=[],solid=(cx,cz,w,d)=>solids.push([cx-w/2,cx+w/2,cz-d/2,cz+d/2]);
function cv(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function sign(txt,w,h,{bg='#c4161c',fg='#fff',size=64}={}){
  const L=txt.split('\n'),t=cv(512,Math.round(512*h/w),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=6;g.strokeRect(8,8,W-16,H-16);
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`800 ${size}px "Plus Jakarta Sans",sans-serif`;L.forEach((l,i)=>g.fillText(l,W/2,H*(i+.5)/L.length))});
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));
}
const place=(o,x,y,z,ry=0)=>{o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);return o};

/* langit, matahari terbenam, gunung */
const skyTex=cv(16,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);[[0,'#1d1b4d'],[.3,'#6a3d8f'],[.44,'#f0647a'],[.5,'#ffb870'],[1,'#ffd9a0']].forEach(([o,c])=>gr.addColorStop(o,c));g.fillStyle=gr;g.fillRect(0,0,w,h)});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(300,16,16),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false})));
const sun=new THREE.Mesh(new THREE.SphereGeometry(11,20,16),new THREE.MeshBasicMaterial({color:0xffe2a0,fog:false}));sun.position.set(-60,45,170);scene.add(sun);
scene.add(new THREE.HemisphereLight(0xffd9b0,0x3a2a48,1.05));
const dl=new THREE.DirectionalLight(0xff9b5e,1.1);dl.position.set(-20,30,60);scene.add(dl);
[[-3.5,-1],[3.5,-1],[0,2.6]].forEach(([x,z])=>{const l=new THREE.PointLight(0xffe2b8,26,13,2);l.position.set(x,2.8,z);scene.add(l)});

/* ============ ruangan warnet ============ */
const floorTex=cv(256,256,(g,w,h)=>{g.fillStyle='#d8c7a3';g.fillRect(0,0,w,h);g.strokeStyle='#8a5a2b';g.lineWidth=3;g.fillStyle='#c19a63';
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let k=0;k<4;k++){g.save();g.translate(64+i*128,64+j*128);g.rotate(k*Math.PI/2);g.beginPath();g.ellipse(0,-30,17,30,0,0,7);g.fill();g.stroke();g.restore()}});
floorTex.wrapS=floorTex.wrapT=THREE.RepeatWrapping;floorTex.repeat.set(7,5);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,10),M(0xffffff,{map:floorTex,roughness:.5}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const ceil=new THREE.Mesh(new THREE.PlaneGeometry(14,10),M(0xf3ead6));ceil.rotation.x=Math.PI/2;ceil.position.y=3.2;scene.add(ceil);
const wallM=M(0xf1e1bf),redM=M(0xc4161c),dark=M(0x20242b),wood=M(0x8a5a2b),white=M(0xf5f5f5);
B(14.4,3.2,.2,wallM,0,1.6,-5.1);B(.2,3.2,10,wallM,-7.1,1.6,0);B(.2,3.2,10,wallM,7.1,1.6,0);
B(14,.14,.06,redM,0,1.05,-4.98);B(.06,.14,10,redM,-6.98,1.05,0);B(.06,.14,10,redM,6.98,1.05,0);
/* dinding depan: kaca + pintu terbuka */
const glassM=new THREE.MeshStandardMaterial({color:0xaad8ff,transparent:true,opacity:.16,roughness:.05,side:THREE.DoubleSide,depthWrite:false});
[-4,4].forEach(x=>{B(6,1,.2,wallM,x,.5,5.1);B(6,1.6,.04,glassM,x,1.8,5.1)});
B(14.4,.6,.2,wallM,0,2.9,5.1);[-6,-4,-2,2,4,6].forEach(x=>B(.06,1.6,.08,dark,x,1.8,5.1));[-1,1].forEach(x=>B(.1,2.6,.22,redM,x,1.3,5.1));
/* dekor dinding */
place(sign('WARNET NUSANTARA',7,1,{bg:'#b3001b',fg:'#ffd75e',size:62}),0,2.6,-4.98);
place(sign('MAIN GAME • PRINT • FOTOKOPI\nWIFI: nusantara123',3.6,.9,{bg:'#14213d',fg:'#fff',size:38}),-4.5,2.05,-4.98);
place(sign('🦅\nBhinneka\nTunggal Ika',1.3,1.8,{bg:'#8b0000',fg:'#ffd75e',size:70}),4.8,2.05,-4.98);
place(sign('MENU\n🍜 Indomie  Rp8.000\n🧊 Es Teh  Rp4.000\n☕ Kopi  Rp5.000',2.6,1.7,{bg:'#14532d',size:40}),-6.97,1.9,0.4,Math.PI/2);
place(sign('DILARANG\nMEROKOK & JUDOL 🚫',2.2,1,{bg:'#7f1d1d',size:44}),6.97,1.9,1.2,-Math.PI/2);
[[3.0,'#d00'],[2.8,'#fff']].forEach(([y,c],i)=>place(new THREE.Mesh(new THREE.PlaneGeometry(1.6,.28),new THREE.MeshBasicMaterial({color:c==='#d00'?0xdd1111:0xffffff})),6.97,2.45-i*.28,-1.8,-Math.PI/2));
const ac_=B(.5,.35,1.4,white,6.8,2.7,-3.2);ac_.userData.ac=1;
/* lampu & kipas & neon */
[[-3.5],[3.5]].forEach(([x])=>{[-3,0.6].forEach(z=>B(.12,.05,2,new THREE.MeshBasicMaterial({color:0xffffff}),x,3.17,z))});
const fans=[];[-3.5,3.5].forEach(x=>{const f=new THREE.Group();f.position.set(x,3.0,-1.5);scene.add(f);B(.06,.2,.06,dark,0,.1,0,f);B(.2,.08,.2,dark,0,0,0,f);for(let i=0;i<3;i++){const b=B(.12,.02,1,M(0x8d6e63),0,0,.6,f),p=new THREE.Group();f.remove(b);p.add(b);p.rotation.y=i*Math.PI*2/3;f.add(p)}fans.push(f)});
const neons=[[0xff2d95,0,2.98,-4.9,7.5,0],[0x22d3ee,-6.9,2.98,0,0,Math.PI/2],[0xa855f7,6.9,2.98,0,0,Math.PI/2]].map(([c,x,y,z,w,r])=>{const m=B(w||9.5,.07,.07,new THREE.MeshBasicMaterial({color:c}),x,y,z);m.rotation.y=r;m.visible=false;return m});
/* tanaman & kulkas */
[[-6.4,-4.4],[6.4,-4.4],[-6.4,4.4]].forEach(([x,z])=>{B(.45,.5,.45,M(0xb5651d),x,.25,z);const s=new THREE.Mesh(new THREE.SphereGeometry(.45,10,8),M(0x2e8b3d));s.position.set(x,.95,z);s.scale.y=1.2;scene.add(s)});
B(.9,1.8,.8,white,6.4,.9,4.0);B(.04,.5,.06,dark,5.93,1.3,3.7);solid(6.4,4,.9,.8);

/* meja PC & kursi plastik */
const seats=[],chairM=[M(0xd32f2f),M(0x1976d2)];
for(let i=0;i<8;i++){
  const row=i<4?0:1,x=[-4.8,-1.6,1.6,4.8][i%4],dz=row?-.8:-4.2,cz=dz+1.05;
  B(2.2,.08,.9,wood,x,.74,dz);B(.06,.74,.8,wood,x-1.05,.37,dz);B(.06,.74,.8,wood,x+1.05,.37,dz);solid(x,dz,2.3,1);
  const pc=new THREE.Group();scene.add(pc);
  B(.72,.44,.05,dark,x,1.14,dz-.12,pc);B(.08,.18,.08,dark,x,.9,dz-.12,pc);B(.5,.02,.18,dark,x,.79,dz+.2,pc);B(.22,.44,.42,dark,x+.8,.22,dz,pc);
  const sm=new THREE.MeshBasicMaterial({color:0x0a0c18}),scr=new THREE.Mesh(new THREE.PlaneGeometry(.64,.36),sm);scr.position.set(x,1.14,dz-.09);pc.add(scr);
  const cm=chairM[i%2];B(.5,.06,.5,cm,x,.5,cz,pc);B(.5,.5,.06,cm,x,.78,cz+.25,pc);B(.06,.5,.06,dark,x,.25,cz,pc);
  seats.push({i,x,dz,cz,path:row?[[x,1.6],[x,cz]]:[[0,-2],[x,-2],[x,cz]],pc,sm,lag:false,npc:null});
}
/* kasir & dapur */
const cM=M(0xe0b36a),topM=M(0x5d3a1a);
B(4,1.05,.8,cM,4.2,.52,3.2);B(4.1,.06,.9,topM,4.2,1.08,3.2);solid(4.2,3.2,4.1,.9);
B(.45,.28,.35,dark,4.9,1.25,3.2);B(.34,.2,.03,new THREE.MeshBasicMaterial({color:0x38d977}),4.9,1.3,3.02);
place(sign('KASIR',1.3,.45,{bg:'#14213d',fg:'#ffd75e',size:90}),4.2,1.6,3.0,Math.PI);
B(4,1,.9,cM,-4.2,.5,3.6);B(4.1,.06,1,topM,-4.2,1.03,3.6);solid(-4.2,3.6,4.1,1);
const STN=[{id:'indomie',x:-5.4},{id:'esteh',x:-4.2},{id:'kopi',x:-3}];
const ITEM={indomie:{n:'Indomie Goreng',e:'🍜',p:8000},esteh:{n:'Es Teh Manis',e:'🧊',p:4000},kopi:{n:'Kopi Hitam',e:'☕',p:5000}};
STN.forEach(s=>{const it=ITEM[s.id];place(sign(it.e+'\n'+it.n.split(' ')[0],.9,.7,{bg:'#14532d',size:90}),s.x,1.65,3.2,Math.PI);
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.14,.1,.1,14),M(s.id==='indomie'?0xffffff:s.id==='esteh'?0xd9a441:0x6b3e1c));c.position.set(s.x,1.11,3.5);scene.add(c);
  if(s.id==='indomie'){const n=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.05,12),M(0xe6a23c));n.position.set(s.x,1.17,3.5);scene.add(n)}});

/* ============ dunia luar: jalan, sawah, gunung, motor ============ */
const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500),M(0x5f9f45,{roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.03;scene.add(ground);
B(300,.08,1.6,M(0xb8b2a6),0,.02,5.9);
const lineTex=cv(128,8,(g,w,h)=>{g.fillStyle='#2b2b31';g.fillRect(0,0,w,h);g.fillStyle='#f4e04d';g.fillRect(0,2,70,4)});lineTex.wrapS=THREE.RepeatWrapping;lineTex.repeat.set(60,1);
const road=new THREE.Mesh(new THREE.PlaneGeometry(300,5.5),new THREE.MeshStandardMaterial({map:lineTex,roughness:.9}));road.rotation.x=-Math.PI/2;road.position.set(0,.01,9.4);scene.add(road);
for(let i=0;i<9;i++){const s=B(300,.05,5,M(i%2?0x86d155:0x5aa238,{roughness:.6}),0,0,16+i*6);s.position.y=.0}
for(let i=0;i<22;i++){const a=i/22*Math.PI*2+rnd(-.1,.1),r=rnd(125,150),h=rnd(12,30);const m=new THREE.Mesh(new THREE.ConeGeometry(rnd(24,40),h,6),M(pick([0x4a6b8a,0x3f5f7e,0x557a95]),{flatShading:true}));m.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);scene.add(m)}
const leafM=M(0x2e8b3d),trunkM=M(0x7a5230);
function palm(x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const t=B(.2,4.4,.2,trunkM,0,2.2,0,g);t.rotation.z=rnd(-.1,.1);
  for(let i=0;i<7;i++){const gm=new THREE.BoxGeometry(.28,.04,2.3);gm.translate(0,0,1.15);const l=new THREE.Mesh(gm,leafM);l.position.y=4.4;l.rotation.order='YXZ';l.rotation.y=i/7*Math.PI*2;l.rotation.x=.5;g.add(l)}}
for(let i=0;i<18;i++)palm(rnd(-45,45),rnd(13,32));[-8.5,8.5,-12,12].forEach(x=>palm(x,7.2));
for(let i=0;i<9;i++){const x=-55+i*14+rnd(-3,3),z=rnd(26,48),c=pick([0xf2e3c0,0xe8d0a0,0xd9e7c4,0xf0c8c0]);B(5,3,4,M(c),x,1.5,z);const r=new THREE.Mesh(new THREE.ConeGeometry(4.3,1.8,4),M(0xa8442a));r.rotation.y=Math.PI/4;r.position.set(x,3.9,z);scene.add(r)}
for(let x=-60;x<=60;x+=20){B(.12,4.5,.12,dark,x,2.25,6.4);B(.4,.15,.3,new THREE.MeshBasicMaterial({color:0xfff2b0}),x,4.5,6.4)}
const motors=[];
function motor(c){const g=new THREE.Group(),bm=M(c);B(.35,.3,1.2,bm,0,.55,0,g);B(.3,.1,.5,dark,0,.78,-.15,g);B(.5,.06,.06,dark,0,.95,.55,g);
  [-.6,.6].forEach(z=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.12,12),dark);w.rotation.z=Math.PI/2;w.position.set(0,.28,z);g.add(w)});
  B(.3,.5,.22,M(0x2e7d32),0,1.1,-.1,g);const h=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),M(0x222222));h.position.set(0,1.5,-.1);g.add(h);
  B(.12,.12,.04,new THREE.MeshBasicMaterial({color:0xfff2b0}),0,.85,.62,g);return g}
[[8.1,7,0xd32f2f],[8.4,9,0x1565c0],[10.7,-8,0xf9a825],[10.5,-6.5,0x6a1b9a]].forEach(([z,v,c],i)=>{const m=motor(c);m.position.set(-100+i*45,0,z);m.rotation.y=v>0?Math.PI/2:-Math.PI/2;m.userData.v=v;scene.add(m);motors.push(m)});
[-8.5,10].forEach((x,i)=>{const m=motor(i?0x424242:0xc62828);m.position.set(x,0,6.7);m.rotation.y=Math.PI/2*(i?1:-1)+.3;scene.add(m)});

/* ============ NPC ============ */
const NAMES=['Budi','Siti','Joko','Dewi','Rizky','Ayu','Agus','Putri','Bima','Nina','Dimas','Rani'];
function buildNPC(){
  const g=new THREE.Group(),girl=Math.random()<.5,mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.85});
  const sk=mat(pick([0xf1c27d,0xe0ac69,0xc68642,0x8d5524])),shirt=mat(pick([0xc62828,0x1565c0,0x2e7d32,0xf9a825,0x6a1b9a,0xef6c00,0x00838f])),pants=mat(pick([0x263238,0x1a237e,0x4e342e,0x37474f]));
  const add=(geo,m,x,y,z,p=g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o};
  add(new THREE.BoxGeometry(.44,.6,.26),shirt,0,1.15,0);
  const hz=girl?.03:0;add(new THREE.SphereGeometry(.17,14,12),sk,0,1.62,hz);
  [-.06,.06].forEach(x=>add(new THREE.SphereGeometry(.02,6,6),mat(0x111111),x,1.64,.15+hz));
  if(girl&&Math.random()<.6){const h=add(new THREE.SphereGeometry(.2,14,12),mat(pick([0xf48fb1,0x90caf9,0xa5d6a7,0xffe082,0xffffff])),0,1.6,-.03);h.scale.set(1,1.06,1.05)}
  else{const hair=add(new THREE.SphereGeometry(.18,12,8,0,Math.PI*2,0,Math.PI/2),mat(0x111111),0,1.64,-.01);hair.rotation.x=-.2;
    if(!girl&&Math.random()<.35)add(new THREE.CylinderGeometry(.14,.15,.11,12),mat(0x111111),0,1.8,0)}
  const limb=(w,h,m,x,y)=>{const p=new THREE.Group();p.position.set(x,y,0);add(new THREE.BoxGeometry(w,h,w),m,0,-h/2,0,p);g.add(p);return p};
  return{g,arms:[limb(.11,.56,shirt,-.28,1.42),limb(.11,.56,shirt,.28,1.42)],legs:[limb(.17,.85,pants,-.11,.85),limb(.17,.85,pants,.11,.85)]};
}
const slots=[null,null,null],SLOTX=[3,4.2,5.4];
const seen=new Set(),hint=(k,m)=>{if(seen.has(k))return;seen.add(k);toast(m,4800)};
const pat=()=>1+.25*S.fan;
function rate(score){score=clamp(score+.15*S.deco,1,5);S.rep=clamp(S.rep+(score-S.rep)*.1,1,5)}
class NPC{
  constructor(seat,demo){
    const m=buildNPC();this.g=m.g;this.arms=m.arms;this.legs=m.legs;scene.add(this.g);
    Object.assign(this,{name:pick(NAMES),seat,speed:rnd(1.3,1.7),path:[],ph:0,seed:rnd(0,6),state:'in',t:0,order:null,ordered:false,oT:0,lagT:0,mood:1,slot:-1,fee:0,sit:false,walking:false,play:rnd(34,60),bubEl:null,bubKey:''});
    seat.npc=this;
    if(demo){this.g.position.set(seat.x,0,seat.cz);this.g.rotation.y=Math.PI;this.sit=true;this.state='demo';G.demo.push(this)}
    else{this.g.position.set(0,0,6.3);this.path=[[0,4.8],[0,1.6],...seat.path.map(p=>[...p])];G.npcs.push(this);sfx.door()}
  }
  at(h=2.1){return new THREE.Vector3(this.g.position.x,this.g.position.y+h,this.g.position.z)}
  arrive(){
    if(this.state==='in'){this.sit=true;this.g.rotation.y=Math.PI;this.state='play';this.t=0}
    else if(this.state==='toQueue'){this.g.rotation.y=0;this.state='pay';this.t=0;hint('pay','💰 Pelanggan selesai main! Dekati dan terima bayaran.')}
    else if(this.state==='out')this.dispose();
  }
  finish(){
    const k=slots.indexOf(null);if(k<0)return;slots[k]=this;this.slot=k;this.sit=false;this.g.position.y=0;
    const p=[...this.seat.path].reverse().slice(1);p.push([0,1.6],[SLOTX[k],1.6],[SLOTX[k],2.2]);
    this.path=p;this.state='toQueue';this.fee=Math.round(this.play/10*2)*500+S.deco*500;this.seat.npc=null;this.seat.lag=false;
  }
  leave(){
    let p;
    if(this.slot>=0){const x=SLOTX[this.slot];slots[this.slot]=null;this.slot=-1;p=[[x,1.9],[0,1.9]]}
    else{p=[...this.seat.path].reverse().slice(1);p.push([0,1.6]);this.sit=false;this.g.position.y=0;if(this.seat.npc===this){this.seat.npc=null;this.seat.lag=false}}
    this.path=[...p,[0,4.8],[0,6.6]];this.state='out';this.order=null;this.speed=1.9;
  }
  angry(msg,score){toast(`😡 ${this.name}: ${msg}`);rate(score);G.lost++;fl('😡',this.at(),'');sfx.err();this.leave()}
  collect(){const gain=this.fee+(this.mood>=1?500:0);S.money+=gain;G.earned+=gain;G.served++;S.served++;rate(this.mood>=1?5:3.5);sfx.coin();fl('+'+rp(gain),this.at(),'');this.leave()}
  deliver(){const it=ITEM[this.order],g=it.p+(Math.random()<.5?1000:0);S.money+=g;G.earned+=g;this.order=null;this.mood=Math.min(1.5,this.mood+.2);G.hold=null;sfx.coin();fl('+'+rp(g),this.at(),'')}
  tick(dt){
    this.t+=dt;const p=pat();
    if(this.state==='play'){
      if(!this.seat.lag&&this.t>6&&Math.random()<dt*.025*(1-.28*S.fiber)){this.seat.lag=true;this.lagT=0;sfx.err();hint('lag','⚠️ PC pelanggan lag! Dekati dan perbaiki.')}
      if(!this.ordered&&this.t>5&&Math.random()<dt*.06){this.order=pick(Object.keys(ITEM));this.ordered=true;this.oT=0;sfx.pick();hint('ord','🍜 Ada pesanan! Ambil di dapur (kiri depan), lalu antar.')}
      if(this.seat.lag){this.lagT+=dt;if(this.lagT>24*p)return this.angry('PC-nya lag terus!',1)}
      if(this.order){this.oT+=dt;if(this.oT>45*p){this.order=null;this.mood-=.5;rate(2.5);fl('😒',this.at(),'')}}
      if(!this.seat.lag&&this.t>this.play)this.finish();
    }else if(this.state==='pay'&&this.t>30*p)this.angry('Kelamaan! Kabur tanpa bayar.',1);
  }
  bubble(){const p=pat();
    if(this.state==='pay')return['💰',1-this.t/(30*p)];
    if(this.state==='play'){if(this.seat.lag)return['⚠️',1-this.lagT/(24*p)];if(this.order)return[ITEM[this.order].e,1-this.oT/(45*p)]}
    return null}
  move(dt){
    const g=this.g;this.walking=false;
    if(this.path.length){const[tx,tz]=this.path[0],dx=tx-g.position.x,dz=tz-g.position.z,d=Math.hypot(dx,dz),st=this.speed*dt;this.walking=true;this.ph+=dt*this.speed*3.4;
      if(d<=st){g.position.x=tx;g.position.z=tz;this.path.shift();if(!this.path.length)this.arrive()}
      else{g.position.x+=dx/d*st;g.position.z+=dz/d*st;g.rotation.y=lerpAngle(g.rotation.y,Math.atan2(dx,dz),Math.min(1,dt*10))}}
    const[aL,aR]=this.arms,[lL,lR]=this.legs;
    if(this.sit){lL.rotation.x=lR.rotation.x=-1.5;g.position.y=-.38;const k=Math.sin(T*9+this.seed)*.08;aL.rotation.x=-1.15+k;aR.rotation.x=-1.15-k}
    else if(this.walking){const s=Math.sin(this.ph)*.7;lL.rotation.x=s;lR.rotation.x=-s;aL.rotation.x=-s*.8;aR.rotation.x=s*.8;g.position.y=Math.abs(Math.sin(this.ph))*.03}
    else{lL.rotation.x=lR.rotation.x=aL.rotation.x=aR.rotation.x=0;g.position.y=0}
  }
  dispose(){scene.remove(this.g);this.bubEl?.remove();const i=G.npcs.indexOf(this);if(i>=0)G.npcs.splice(i,1);if(this.slot>=0)slots[this.slot]=null;if(this.seat.npc===this){this.seat.npc=null;this.seat.lag=false}}
}
function clearNPCs(){[...G.npcs,...G.demo].forEach(n=>n.dispose());G.npcs.length=0;G.demo.length=0;slots.fill(null);seats.forEach(s=>{s.npc=null;s.lag=false})}

/* ============ UI helper ============ */
const _v=new THREE.Vector3();
function proj(v,e){_v.copy(v).project(cam);if(_v.z>1||Math.abs(_v.x)>1.2){e.style.display='none';return}e.style.display='';e.style.transform=`translate(${(_v.x*.5+.5)*innerWidth}px,${(-_v.y*.5+.5)*innerHeight}px) translate(-50%,-110%)`}
function fl(txt,v,cls){const e=document.createElement('div');e.className='fl '+cls;e.textContent=txt;_v.copy(v).project(cam);if(_v.z>1)return;e.style.left=(_v.x*.5+.5)*innerWidth+'px';e.style.top=(-_v.y*.5+.5)*innerHeight+'px';$('#fx').append(e);setTimeout(()=>e.remove(),1400)}
function toast(m,ms=2600){const d=document.createElement('div');d.className='toast glass';d.textContent=m;const c=$('#toasts');c.append(d);while(c.children.length>3)c.firstChild.remove();setTimeout(()=>d.remove(),ms)}
function updateBubbles(){
  for(const n of G.npcs){const b=n.bubble();
    if(!b){if(n.bubEl){n.bubEl.remove();n.bubEl=null;n.bubKey=''}continue}
    if(!n.bubEl){n.bubEl=document.createElement('div');n.bubEl.className='bub';$('#labels').append(n.bubEl)}
    if(n.bubKey!==b[0]){n.bubKey=b[0];n.bubEl.innerHTML=`${b[0]}<i></i>`}
    const bar=n.bubEl.firstElementChild||n.bubEl.querySelector('i');const r=clamp(b[1],0,1);bar.style.width=r*100+'%';bar.style.background=r<.3?'#e74c3c':r<.6?'#f1c40f':'#2ecc71';
    proj(n.at(2.15),n.bubEl)}
}
const cache={};const txt=(sel,v)=>{if(cache[sel]!==v){cache[sel]=v;$(sel).textContent=v}};
function hud(){
  txt('#money',rp(S.money));const r=Math.round(S.rep);txt('#rep','★'.repeat(r)+'☆'.repeat(5-r)+' '+S.rep.toFixed(1));
  const left=Math.max(0,DAY-G.t);txt('#dayNo',`Hari ${S.day} · ${G.closed?'🔔 TUTUP':Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0')}`);
  $('#timeFill').style.width=Math.min(100,G.t/DAY*100)+'%';
  const h=$('#hold');h.classList.toggle('hidden',!G.hold);if(G.hold)txt('#hold','Bawa: '+ITEM[G.hold].e+' '+ITEM[G.hold].n);
}

/* ============ interaksi ============ */
function nearest(){
  let best=null,bd=2.4;
  const test=(x,z,text,run)=>{const d=Math.hypot(x-P.x,z-P.z);if(d<bd){const t=text();if(t){bd=d;best={text:t,run}}}};
  STN.forEach(s=>test(s.x,3.4,()=>G.hold?`Tangan penuh (${ITEM[G.hold].e}). Antar dulu!`:`Ambil ${ITEM[s.id].e} ${ITEM[s.id].n}`,()=>{if(G.hold)return sfx.err();G.hold=s.id;sfx.pick()}));
  test(4.2,3.1,()=>'Buka Toko Upgrade 🛒',openShop);
  for(const n of G.npcs){const q=n.g.position;
    if(n.state==='pay')test(q.x,q.z,()=>`Terima bayaran ${rp(n.fee)} dari ${n.name}`,()=>n.collect());
    else if(n.state==='play')test(q.x,q.z,()=>{
      if(n.order&&G.hold===n.order)return`Antar ${ITEM[n.order].n} ke ${n.name}`;
      if(n.seat.lag)return`Perbaiki PC ${n.name} (lag!)`;
      if(n.order)return`${n.name} pesan ${ITEM[n.order].e} — ambil di dapur`;return null},
      ()=>{if(n.order&&G.hold===n.order)n.deliver();else if(n.seat.lag){n.seat.lag=false;n.lagT=0;n.mood=Math.min(1.5,n.mood+.1);sfx.pick();fl('✅ Beres!',n.at(),'')}else{sfx.err();toast(G.hold?'Salah pesanan!':'Ambil pesanannya di dapur dulu')}});
  }
  return best;
}
function interact(){if(G.mode!=='play')return;const r=nearest();if(r)r.run();else sfx.click()}

/* ============ pemain & input ============ */
const P={x:0,z:3,yaw:0,pitch:0,vx:0,vz:0,bob:0},keys={},joy={id:null,x:0,y:0,ox:0,oy:0},lk={id:null,x:0,y:0};
function look(dx,dy,k){P.yaw-=dx*k*set.sens;P.pitch=clamp(P.pitch-dy*k*set.sens,-1.3,1.3)}
function movePlayer(dt){
  let fx=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y,sx=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x;
  const l=Math.hypot(fx,sx);if(l>1){fx/=l;sx/=l}
  const sp=keys.ShiftLeft||keys.ShiftRight||l>.95&&TOUCH?4.4:3.1,sn=Math.sin(P.yaw),cs=Math.cos(P.yaw),k=Math.min(1,dt*12);
  P.vx+=((-sn*fx+cs*sx)*sp-P.vx)*k;P.vz+=((-cs*fx-sn*sx)*sp-P.vz)*k;
  let nx=P.x+P.vx*dt,nz=P.z+P.vz*dt;
  for(const b of solids){const cx=clamp(nx,b[0],b[1]),cz=clamp(nz,b[2],b[3]),dx=nx-cx,dz=nz-cz,d=Math.hypot(dx,dz);if(d<.32){if(d>1e-4){nx=cx+dx/d*.32;nz=cz+dz/d*.32}else nx=b[0]-.32}}
  P.x=clamp(nx,-6.6,6.6);P.z=clamp(nz,-4.5,4.5);P.bob+=Math.hypot(P.vx,P.vz)*dt*2.6;
  cam.position.set(P.x,1.65+Math.sin(P.bob)*.025,P.z);cam.rotation.set(P.pitch,P.yaw,0);
}
addEventListener('keydown',e=>{keys[e.code]=true;if(G.mode==='play'){if(e.code==='Space')e.preventDefault();if(e.code==='KeyE'||e.code==='Space')interact();if(e.code==='KeyU')openShop();if(e.code==='KeyP')pause()}
  else if(e.code==='KeyP'&&G.mode==='pause')resume();else if(e.code==='KeyU'&&G.mode==='shop')closeShop();});
addEventListener('keyup',e=>keys[e.code]=false);
let mdown=false;
canvas.addEventListener('mousedown',()=>{mdown=true;if(G.mode==='play'&&document.pointerLockElement===canvas)interact()});
addEventListener('mouseup',()=>mdown=false);
addEventListener('mousemove',e=>{if(G.mode==='play'&&(document.pointerLockElement===canvas||(G.dragMode&&mdown)))look(e.movementX,e.movementY,.0022)});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==canvas&&G.mode==='play'&&!TOUCH&&!G.dragMode)pause()});
document.addEventListener('pointerlockerror',()=>{G.dragMode=true});
addEventListener('blur',()=>{if(G.mode==='play')pause();Object.keys(keys).forEach(k=>keys[k]=false)});
/* sentuhan: kiri = joystick, kanan = lihat */
const joyEl=$('#joy'),knob=$('#knob');
addEventListener('touchstart',e=>{if(G.mode!=='play')return;for(const t of e.changedTouches){if(t.target.closest('button'))continue;
  if(t.clientX<innerWidth*.45&&joy.id===null){joy.id=t.identifier;joy.ox=t.clientX;joy.oy=t.clientY;joyEl.style.display='block';joyEl.style.left=t.clientX+'px';joyEl.style.top=t.clientY+'px';knob.style.transform='none'}
  else if(lk.id===null){lk.id=t.identifier;lk.x=t.clientX;lk.y=t.clientY}}},{passive:false});
addEventListener('touchmove',e=>{if(G.mode!=='play')return;e.preventDefault();for(const t of e.changedTouches){
  if(t.identifier===joy.id){let dx=t.clientX-joy.ox,dy=t.clientY-joy.oy;const d=Math.hypot(dx,dy),m=55;if(d>m){dx*=m/d;dy*=m/d}joy.x=dx/m;joy.y=dy/m;knob.style.transform=`translate(${dx}px,${dy}px)`}
  else if(t.identifier===lk.id){look(t.clientX-lk.x,t.clientY-lk.y,.0055);lk.x=t.clientX;lk.y=t.clientY}}},{passive:false});
const tend=e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy.id=null;joy.x=joy.y=0;joyEl.style.display='none'}if(t.identifier===lk.id)lk.id=null}};
addEventListener('touchend',tend);addEventListener('touchcancel',tend);
$('#act').addEventListener('touchstart',e=>{e.preventDefault();interact()},{passive:false});$('#act').addEventListener('click',interact);

/* ============ alur game ============ */
const seatsFree=()=>seats.filter(s=>s.i<S.pcs&&!s.npc);
function applyUpgrades(){seats.forEach(s=>s.pc.visible=s.i<S.pcs);neons.forEach((n,i)=>n.visible=i<S.deco);ac_.visible=S.fan>=2}
function lock(){if(TOUCH)return;G.dragMode=false;try{const r=canvas.requestPointerLock();r&&r.catch&&r.catch(()=>{G.dragMode=true})}catch{G.dragMode=true}}
function fullscreen(){try{const d=document.documentElement;if(document.fullscreenElement)document.exitFullscreen();else Promise.resolve((d.requestFullscreen||d.webkitRequestFullscreen).call(d)).catch(()=>{})}catch{}
  try{screen.orientation.lock('landscape').catch(()=>{})}catch{}}
const show=id=>{$$('.scr').forEach(e=>e.classList.add('hidden'));if(id)$(id).classList.remove('hidden')};
function startDay(){clearNPCs();Object.assign(G,{t:0,closed:false,spawn:2,earned:0,served:0,lost:0,hold:null,mode:'play'});P.x=0;P.z=3;P.yaw=0;P.pitch=0;P.vx=P.vz=0;
  applyUpgrades();show();$('#hud').classList.remove('hidden');$('#touch').classList.toggle('hidden',!TOUCH);lock();
  toast(`☀️ Hari ${S.day} dimulai! Warnet buka.`);hint('start','Selamat datang! Layani pelanggan yang datang 👋')}
function startGame(fresh){ac();sfx.click();if(fresh){S={...DEF};seen.clear()}save();if(TOUCH)fullscreen();startDay()}
function toMenu(){clearNPCs();G.mode='menu';$('#hud').classList.add('hidden');$('#touch').classList.add('hidden');document.exitPointerLock?.();menuSetup();show('#menu')}
function pause(){if(G.mode!=='play')return;G.mode='pause';document.exitPointerLock?.();show('#pause')}
function resume(){G.mode='play';show();lock()}
function endDay(){
  G.mode='summary';document.exitPointerLock?.();const cost=20000+5000*S.pcs,before=S.money;S.money=Math.max(0,S.money-cost);save();
  const rows=[['💵 Pendapatan hari ini',rp(G.earned)],['🙂 Pelanggan dilayani',G.served],['😡 Pelanggan kabur',G.lost],['⚡ Listrik & sewa','-'+rp(Math.min(cost,before))],['⭐ Rating warnet',S.rep.toFixed(2)+' / 5'],['💰 Saldo',rp(S.money)]];
  $('#sumList').innerHTML=rows.map(([a,b])=>`<div class="stat"><span>${a}</span><b>${b}</b></div>`).join('');
  $('#sumTitle').textContent=S.rep>=4.5?'🏆 Warnet Legendaris!':S.rep>=3.5?'🔔 Warnet Tutup — Mantap!':'🔔 Warnet Tutup';sfx.up();show('#summary');
}
function playUpdate(dt){
  G.t+=dt;movePlayer(dt);
  if(!G.closed){G.spawn-=dt;
    if(G.spawn<=0){G.spawn=Math.max(4,9-S.deco*.8-S.fiber*.7-(S.rep-3)*.6)*rnd(.8,1.2);const f=seatsFree();if(f.length)new NPC(pick(f))}
    if(G.t>=DAY){G.closed=true;toast('🔔 Warnet tutup! Layani sisa pelanggan.',4000)}}
  else if(!G.npcs.length||G.t>DAY+40)return endDay();
  for(const n of[...G.npcs]){n.tick(dt);n.move(dt)}
  const r=nearest(),t=r?r.text:'';const pr=$('#prompt');pr.classList.toggle('hidden',!r);txt('#pText',t);
  updateBubbles();hud();
}
function menuSetup(){clearNPCs();S.pcs=Math.max(S.pcs,4);applyUpgrades();[0,2,3].forEach(i=>new NPC(seats[i],true))}
function worldUpdate(dt){
  fans.forEach(f=>f.rotation.y+=dt*(4+S.fan*2));
  motors.forEach(m=>{m.position.x+=m.userData.v*dt;if(Math.abs(m.position.x)>130)m.position.x=-Math.sign(m.userData.v)*130});
  seats.forEach(s=>{if(!s.pc.visible)return;const n=s.npc,on=n&&(n.state==='play'||n.state==='demo');
    if(!on)s.sm.color.set(0x0a0c18);else if(s.lag)s.sm.color.set(Math.sin(T*10)>0?0xff2a2a:0x7a0d0d);else s.sm.color.setHSL((T*.08+s.i*.17)%1,.75,.5)});
}

/* ============ toko ============ */
const UP=[
 {k:'pcs',e:'🖥️',n:'Tambah PC Gaming',d:'Kursi & PC baru, lebih banyak pelanggan sekaligus.',max:4,lvl:()=>S.pcs-4,cost:l=>120000+40000*l},
 {k:'fan',e:'❄️',n:'Kipas Angin & AC',d:'Pelanggan lebih sabar (+25% per level).',max:3,lvl:()=>S.fan,cost:l=>80000*(l+1)},
 {k:'fiber',e:'📶',n:'Internet Fiber',d:'PC jarang lag & pelanggan lebih sering datang.',max:3,lvl:()=>S.fiber,cost:l=>100000*(l+1)},
 {k:'deco',e:'🎮',n:'Neon & Dekorasi',d:'Warnet makin keren: rating & bayaran naik.',max:3,lvl:()=>S.deco,cost:l=>70000*(l+1)}];
function renderShop(){
  txt('#shopMoney',rp(S.money));
  $('#shopList').innerHTML=UP.map(u=>{const l=u.lvl(),full=l>=u.max,c=u.cost(l);
    return`<div class="item"><div class="e">${u.e}</div><div><h3>${u.n}</h3><small>${u.d}</small><div class="pips">${Array.from({length:u.max},(_,i)=>`<i class="${i<l?'on':''}"></i>`).join('')}</div></div>
    <button class="btn sm ${full?'':'gold'}" data-k="${u.k}" ${full||S.money<c?'disabled':''}>${full?'MAKS':rp(c)}</button></div>`}).join('');
  $$('#shopList button').forEach(b=>b.onclick=()=>{const u=UP.find(x=>x.k===b.dataset.k),l=u.lvl(),c=u.cost(l);if(l>=u.max||S.money<c)return sfx.err();
    S.money-=c;u.k==='pcs'?S.pcs++:S[u.k]++;applyUpgrades();save();sfx.up();renderShop()});
}
function openShop(){if(G.mode!=='play')return;G.mode='shop';document.exitPointerLock?.();renderShop();show('#shop')}
function closeShop(){G.mode='play';show();lock()}

/* ============ tombol & menu ============ */
const on=(sel,fn)=>$(sel).addEventListener('click',()=>{ac();sfx.click();fn()});
function openPanel(id,back){G.back=back;show(id)}
on('#bPlay',()=>startGame(false));on('#bNew',()=>startGame(true));
on('#bHow',()=>openPanel('#how','#menu'));on('#bSet',()=>openPanel('#settings','#menu'));
on('#bHow2',()=>openPanel('#how','#pause'));on('#bSet2',()=>openPanel('#settings','#pause'));
$$('.back').forEach(b=>b.addEventListener('click',()=>{sfx.click();show(G.back)}));
on('#bResume',resume);on('#bQuit',()=>{save();toMenu()});on('#bShopClose',closeShop);
on('#bNext',()=>{S.day++;save();startDay()});on('#btnPause',pause);on('#btnShop',openShop);on('#bFS',fullscreen);
const sl=(id,key,fn)=>{const e=$(id);e.value=set[key];e.addEventListener('input',()=>{set[key]=+e.value;saveSet();fn?.()})};
sl('#sM','m');sl('#sS','s');sl('#sSens','sens');
$('#sHQ').value=set.hq?'1':'0';$('#sHQ').addEventListener('change',e=>{set.hq=+e.target.value;saveSet();resize()});
$('#bPlay').textContent=hasSave?'▶ Lanjutkan':'▶ Mulai Main';$('#bNew').classList.toggle('hidden',!hasSave);

/* ============ loop ============ */
menuSetup();show('#menu');
let last=performance.now();
R.setAnimationLoop(now=>{
  const dt=Math.min((now-last)/1000,.1);last=now;T+=dt;worldUpdate(dt);
  if(G.mode==='menu'){const a=Math.sin(T*.2);cam.position.set(a*3.5,1.75,3.9);cam.rotation.set(-.08,-a*.25,0);G.demo.forEach(n=>n.move(dt))}
  else if(G.mode==='play')playUpdate(dt);
  R.render(scene,cam);
});
