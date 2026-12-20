// 린우의 헤어살롱 3D 엔진: 큰 머리 3D 인형, 머리카락 물리, 화장 칠하기, 무대, 사진
// 인형과 요정은 모두 이 게임을 위해 코드로 새로 만든 모양이에요.
import * as THREE from './three.min.js';
import {ITEM,FAIRY,shade,heartD,starD,snowD} from './art2d.js';

const V3=THREE.Vector3;
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
export const HY=2.55;            // 머리 중심 높이 (발바닥 0)
const HEAD_C=new V3(0,HY,0);
const NSEG=14;                   // 머리카락 한 가닥의 마디 수
const NPT=NSEG+1;

/* ========== 공통 재료 ========== */
const texCache=new Map();
function canvasTex(c,repeat){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;}
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function plastic(color,o={}){return new THREE.MeshPhysicalMaterial({color,roughness:.32,clearcoat:.8,clearcoatRoughness:.25,...o});}
function satin(color,o={}){return new THREE.MeshPhysicalMaterial({color,roughness:.55,sheen:1,sheenRoughness:.4,sheenColor:new THREE.Color(shade(color,.5)),...o});}
const GOLD=()=>new THREE.MeshStandardMaterial({color:'#ffcf4a',metalness:.85,roughness:.22});
const SILVER=()=>new THREE.MeshStandardMaterial({color:'#eef2ff',metalness:.85,roughness:.18});
function gemMat(color){return new THREE.MeshPhysicalMaterial({color,roughness:.05,metalness:0,clearcoat:1,iridescence:.6,emissive:color,emissiveIntensity:.18,flatShading:true});}

// 머리카락 결 무늬 (가닥 방향으로 가는 줄)
function hairStrandTex(solid){
  const key=solid?'hairS':'hair';if(texCache.has(key))return texCache.get(key);
  const c=mkCanvas(256,256),g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,256,256);
  for(let i=0;i<220;i++){const x=Math.random()*256,v=200+Math.random()*55|0;g.strokeStyle=`rgba(${v-30},${v-30},${v-20},${rand(.08,.22)})`;g.lineWidth=rand(.6,2.2);
    g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+rand(-6,6),85,x+rand(-6,6),170,x+rand(-4,4),256);g.stroke();}
  // 가장자리는 들쭉날쭉하게 투명
  if(!solid){const id=g.getImageData(0,0,256,256),d=id.data;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const e=Math.min(x,255-x)/256,n=(Math.sin(y*.9+x*.3)*.5+.5)*.03+Math.random()*.02;if(e<.02+n)d[(y*256+x)*4+3]=0;}
  g.putImageData(id,0,0);}
  const t=canvasTex(c,true);texCache.set(key,t);return t;
}
function dotTex(kind){
  if(texCache.has(kind))return texCache.get(kind);
  const c=mkCanvas(64,64),g=c.getContext('2d');
  if(kind==='spark'){g.translate(32,32);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-30);g.quadraticCurveTo(0,0,30,0);g.quadraticCurveTo(0,0,0,30);g.quadraticCurveTo(0,0,-30,0);g.quadraticCurveTo(0,0,0,-30);g.fill();
    const r=g.createRadialGradient(0,0,0,0,0,14);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.beginPath();g.arc(0,0,14,0,7);g.fill();}
  else{const r=g.createRadialGradient(26,24,2,32,32,30);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.6,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.beginPath();g.arc(32,32,30,0,7);g.fill();}
  const t=new THREE.CanvasTexture(c);texCache.set(kind,t);return t;
}

/* ========== 2D 모양을 3D로 (하트, 별, 달) ========== */
function heartShape(r){const s=new THREE.Shape();s.moveTo(0,-r);s.bezierCurveTo(-r*1.7,r*.15,-r*.95,r*1.45,0,r*.55);s.bezierCurveTo(r*.95,r*1.45,r*1.7,r*.15,0,-r);return s;}
function starShape(R,r){const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,q=i%2?r:R;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q);}return s;}
function moonShape(r){const s=new THREE.Shape();s.absarc(0,0,r,Math.PI*.35,Math.PI*1.65,false);s.absarc(r*.45,0,r*.78,Math.PI*1.45,Math.PI*.55,true);return s;}
function extrude(shape,depth,mat){const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:depth*.6,bevelSize:depth*.5,bevelSegments:4,curveSegments:16});g.center();return new THREE.Mesh(g,mat);}

/* ========== 아이템 (머리핀, 왕관 등) 3D 모양 ========== */
export function makeItem(t){
  const g=new THREE.Group();
  const add=(m,x=0,y=0,z=0)=>{m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;};
  switch(t){
  case 'bow':{const m=plastic('#ff5fa2');for(const s of [-1,1]){const l=add(new THREE.Mesh(new THREE.SphereGeometry(.13,20,14),m),s*.12,0,0);l.scale.set(1.25,.85,.45);l.rotation.z=s*.35;
      const tl=add(new THREE.Mesh(new THREE.CapsuleGeometry(.035,.12,4,8),m),s*.06,-.12,0);tl.rotation.z=s*.5;}
    add(new THREE.Mesh(new THREE.SphereGeometry(.06,16,12),plastic('#ff8cc6')),0,0,.03);break;}
  case 'flower':{const m=plastic('#ffb8d8');for(let i=0;i<5;i++){const a=i/5*Math.PI*2,p=add(new THREE.Mesh(new THREE.SphereGeometry(.085,16,12),m),Math.cos(a)*.1,Math.sin(a)*.1,0);p.scale.set(1,1,.45);}
    add(new THREE.Mesh(new THREE.SphereGeometry(.065,16,12),plastic('#ffe066')),0,0,.03);break;}
  case 'heart':add(extrude(heartShape(.16),.05,plastic('#ff4f8b')));break;
  case 'star':add(extrude(starShape(.19,.085),.05,plastic('#ffe066')));break;
  case 'moon':add(extrude(moonShape(.15),.05,plastic('#ffe066')));break;
  case 'note':{const m=plastic('#9b6bff');const h=add(new THREE.Mesh(new THREE.SphereGeometry(.07,16,12),m),-.05,-.1,0);h.scale.set(1.3,.9,.6);add(new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.28),m),.035,.04,0);break;}
  case 'butterfly':{const m=plastic('#c9a8ff'),m2=plastic('#ffb8e0');for(const s of [-1,1]){const w=add(new THREE.Mesh(new THREE.SphereGeometry(.12,18,12),m),s*.12,.05,0);w.scale.set(1,.85,.25);w.rotation.z=s*.4;
      const w2=add(new THREE.Mesh(new THREE.SphereGeometry(.08,16,12),m2),s*.09,-.1,0);w2.scale.set(1,.8,.25);}
    add(new THREE.Mesh(new THREE.CapsuleGeometry(.025,.16,4,8),plastic('#6a3fb8')));break;}
  case 'snowflake':{const m=plastic('#bfe6ff',{emissive:'#6fb8ff',emissiveIntensity:.15});for(let i=0;i<3;i++){const b=add(new THREE.Mesh(new THREE.BoxGeometry(.4,.04,.03),m));b.rotation.z=i*Math.PI/3;
      for(const s of [-1,1])for(const e of [-1,1]){const k=new THREE.Mesh(new THREE.BoxGeometry(.09,.03,.03),m);k.position.set(e*.13,s*.03,0);k.rotation.z=s*e*.8;b.add(k);}}
    add(new THREE.Mesh(new THREE.SphereGeometry(.04,12,8),m));break;}
  case 'gem':{const m=add(new THREE.Mesh(new THREE.OctahedronGeometry(.13,0),gemMat('#7fd8ff')));m.scale.set(1,1.3,.7);break;}
  case 'crown':{const gm=GOLD();const ring=add(new THREE.Mesh(new THREE.CylinderGeometry(.42,.4,.16,32,1,true),gm));ring.material.side=THREE.DoubleSide;
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2,c=add(new THREE.Mesh(new THREE.ConeGeometry(.07,.2,8),gm),Math.cos(a)*.41,.17,Math.sin(a)*.41);
      const j=add(new THREE.Mesh(new THREE.SphereGeometry(.04,10,8),gemMat(['#ff4f8b','#7fd8ff','#8be0b5','#c49bff'][i%4])),Math.cos(a)*.41,.29,Math.sin(a)*.41);}
    for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;add(new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),gemMat('#ff5fa2')),Math.cos(a)*.42,0,Math.sin(a)*.42);}
    break;}
  case 'tiara':{const sm=SILVER();const band=add(new THREE.Mesh(new THREE.TorusGeometry(.62,.03,8,40,Math.PI*1.05),sm));band.rotation.x=Math.PI/2;band.rotation.z=-Math.PI*.025;
    for(let i=0;i<7;i++){const a=Math.PI*(.2+i*.1),h=i===3?.28:i%2?.16:.12,x=Math.cos(a)*.62,z=Math.sin(a)*.62;
      const sp=add(new THREE.Mesh(new THREE.ConeGeometry(.045,h,6),sm),x,h/2,z);
      add(new THREE.Mesh(i===3?new THREE.OctahedronGeometry(.07):new THREE.SphereGeometry(.035,10,8),gemMat(i===3?'#ff6fb0':'#bfe8ff')),x,h+.02,z);}
    break;}
  }
  return g;
}

/* ========== 얼굴 그림 (1024x1024, 앞쪽 반구에 붙여요) ========== */
const FW=1024;
// 얼굴 좌표: x,y는 -1..1 (위가 +)  ->  그림 좌표
export const F=(x,y)=>[(x+1)/2*FW,(1-y)/2*FW];
const EYE_Y=-0.08,EYE_X=.37,MOUTH_Y=-.5;
const LIPS_P=()=>{const p=new Path2D();const [cx,cy]=F(0,MOUTH_Y);p.moveTo(cx-62,cy-6);p.quadraticCurveTo(cx-30,cy-26,cx,cy-14);p.quadraticCurveTo(cx+30,cy-26,cx+62,cy-6);p.quadraticCurveTo(cx,cy+46,cx-62,cy-6);p.closePath();return p;};
const CHEEK_P=()=>{const p=new Path2D();for(const s of [-1,1]){const [x,y]=F(s*.6,-.36);p.moveTo(x+92,y);p.arc(x,y,92,0,Math.PI*2);}return p;};
const LID_P=()=>{const p=new Path2D();for(const s of [-1,1]){const [x,y]=F(s*EYE_X,EYE_Y);p.ellipse(x,y-92,108,82,0,Math.PI,Math.PI*2);p.ellipse(x,y-92,108,30,0,0,Math.PI);}return p;};
const FACE_P=()=>{const p=new Path2D();p.arc(FW/2,FW/2,FW*.47,0,Math.PI*2);return p;};
export const REGION={lip:LIPS_P(),blush:CHEEK_P(),shadow:LID_P(),glitter:FACE_P(),erase:FACE_P()};

function drawEye(g,cx,cy,dir,st,closed,s=1){
  const ec=st.eye,lash='#3a2232';
  g.save();g.translate(cx,cy);g.scale(s,s);
  if(closed){g.strokeStyle=lash;g.lineWidth=12;g.lineCap='round';g.beginPath();g.moveTo(-70,4);g.quadraticCurveTo(0,40,70,4);g.stroke();
    for(const k of [0,1])lashFlick(g,dir,k,st.lashes,true);g.restore();return;}
  const W=74,H=94;
  g.save();g.beginPath();g.ellipse(0,0,W,H,0,0,Math.PI*2);g.fillStyle='#fff';g.fill();g.clip();
  const ir=g.createLinearGradient(0,-80,0,90);ir.addColorStop(0,shade(ec,-.55));ir.addColorStop(.45,ec);ir.addColorStop(1,shade(ec,.55));
  g.fillStyle=ir;g.beginPath();g.ellipse(0,10,60,80,0,0,Math.PI*2);g.fill();
  g.fillStyle=shade(ec,-.7);g.beginPath();g.ellipse(0,14,28,36,0,0,Math.PI*2);g.fill();
  g.strokeStyle=rgbaHex(shade(ec,-.6),.6);g.lineWidth=5;g.beginPath();g.ellipse(0,10,60,80,0,0,Math.PI*2);g.stroke();
  // 위 그림자
  const sh=g.createLinearGradient(0,-H,0,-20);sh.addColorStop(0,'rgba(60,20,50,.45)');sh.addColorStop(1,'rgba(60,20,50,0)');g.fillStyle=sh;g.fillRect(-W,-H,W*2,H);
  g.fillStyle='#fff';g.beginPath();g.ellipse(-22,-24,22,26,-.3,0,Math.PI*2);g.fill();
  g.globalAlpha=.85;g.beginPath();g.arc(24,40,11,0,Math.PI*2);g.fill();g.globalAlpha=1;
  g.restore();
  // 속눈썹 선
  g.strokeStyle=lash;g.lineCap='round';g.lineJoin='round';
  g.lineWidth=st.lashes==='volume'?20:14;g.beginPath();g.ellipse(0,0,W+3,H+3,0,Math.PI*1.08,Math.PI*1.92);g.stroke();
  g.lineWidth=4;g.globalAlpha=.6;g.beginPath();g.ellipse(0,0,W,H,0,Math.PI*.2,Math.PI*.8);g.stroke();g.globalAlpha=1;
  for(const k of [0,1,2])lashFlick(g,dir,k,st.lashes,false);
  if(st.lashes==='sparkle'){g.fillStyle='#ff8cc6';for(const [x,y,r] of [[dir*-90,-70,9],[dir*-60,-118,7],[0,-120,6]]){sparkle2D(g,x,y,r);} }
  g.restore();
}
function lashFlick(g,dir,k,type,closed){
  const n={basic:2,long:3,volume:3,sparkle:3}[type]||2;if(k>=n)return;
  const L=(type==='long'||type==='sparkle')?40:type==='volume'?32:24;
  const a=Math.PI*(1.12-k*.1);let x=Math.cos(a)*77,y=Math.sin(a)*97;if(closed){x=-66+k*10;y=6;}
  x*=-dir;const ox=x+(-dir)*-L*.9*(1-k*.2),oy=y-L*.8;
  g.lineWidth=type==='volume'?12:9;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(-dir)*-L*.2,oy+4,ox,oy);g.stroke();
}
function sparkle2D(g,x,y,s){g.beginPath();g.moveTo(x,y-s*2);g.quadraticCurveTo(x,y,x+s*2,y);g.quadraticCurveTo(x,y,x,y+s*2);g.quadraticCurveTo(x,y,x-s*2,y);g.quadraticCurveTo(x,y,x,y-s*2);g.fill();}
function rgbaHex(hex,a){const c=hex.replace('#','');return `rgba(${parseInt(c.substr(0,2),16)},${parseInt(c.substr(2,2),16)},${parseInt(c.substr(4,2),16)},${a})`;}
export function lashThumb(st,type){
  const c=mkCanvas(200,160),g=c.getContext('2d');g.fillStyle=st.skin;g.fillRect(0,0,200,160);drawEye(g,100,90,-1,{...st,lashes:type},false,.62);return c.toDataURL();
}

const stickerImgs={};
export function preloadStickers(list){
  return Promise.all(list.map(k=>new Promise(res=>{const i=new Image();i.onload=()=>{stickerImgs[k]=i;res();};i.onerror=res;
    i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="200" height="200">${ITEM[k].svg}</svg>`);})));
}

function drawFace(g,st,mk,opt={}){
  const skin=st.skin;
  g.fillStyle=skin;g.fillRect(0,0,FW,FW);
  // 은은한 볼 홍조와 턱 그림자
  for(const s of [-1,1]){const [x,y]=F(s*.6,-.36);const r=g.createRadialGradient(x,y,0,x,y,100);r.addColorStop(0,'rgba(255,120,150,.32)');r.addColorStop(1,'rgba(255,120,150,0)');g.fillStyle=r;g.fillRect(x-110,y-110,220,220);}
  // 입 (기본)
  g.fillStyle=shade(skin,-.22);g.fill(REGION.lip);
  {const [cx,cy]=F(0,MOUTH_Y);g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(cx,cy+8,22,7,0,0,Math.PI*2);g.fill();
   g.strokeStyle=shade(skin,-.45);g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(cx-56,cy-6);g.quadraticCurveTo(cx,cy+10,cx+56,cy-6);g.stroke();}
  if(mk)g.drawImage(mk,0,0);
  // 눈썹
  g.strokeStyle=shade(st.browColor||'#7a4a2e',-.15);g.lineWidth=11;g.lineCap='round';
  for(const s of [-1,1]){const [x,y]=F(s*EYE_X,EYE_Y);g.beginPath();g.moveTo(x-s*60,y-150);g.quadraticCurveTo(x,y-178,x+s*62,y-156);g.stroke();}
  for(const s of [-1,1]){const [x,y]=F(s*EYE_X,EYE_Y);drawEye(g,x,y,s,st,opt.closed);}
  if(st.stickers)for(const k of st.stickers){const im=stickerImgs[k.t];if(!im)continue;const [x,y]=F(k.x,k.y);g.save();g.translate(x,y);g.rotate(k.r*Math.PI/180);const z=k.s*230;g.drawImage(im,-z/2,-z/2,z,z);g.restore();}
  if(opt.hint){g.save();g.setLineDash([22,18]);g.lineDashOffset=-opt.hintT*60;g.strokeStyle='#fff';g.lineWidth=9;g.shadowColor='#ff5fa2';g.shadowBlur=10;g.stroke(REGION[opt.hint]);g.restore();}
}

/* ========== 머리카락 ========== */
export const HAIR_HEX={pink:'#ff9cc8',gold:'#ffd66b',sky:'#8fd6f7',lavender:'#bea0f2',brown:'#7a4a2e',black:'#3b2b38',mint:'#90e6c9',silver:'#e6e9fb',ice:'#d3eeff',platinum:'#f4ead0',darkbrown:'#3a2418',red:'#ff7474',rainbow:null};
const RAINBOW=['#ff8fb0','#ffb37a','#ffe27a','#9de8b8','#8fd0ff','#c3a6ff'];
function scalpLimit(p){return p.z>0?lerp(-.22,.5,p.z):lerp(-.22,-.55,-p.z);}
function fib(n){const a=[];const g=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){const y=1-(i+.5)/n*2,r=Math.sqrt(1-y*y),t=g*i;a.push(new V3(Math.cos(t)*r,y,Math.sin(t)*r));}return a;}
const ROOTS=(()=>{const out=[];for(const p of fib(620)){const s=scalpLimit(p);if(p.y>s+.03){const bang=p.z>.3&&p.y<s+.36&&Math.abs(p.x)<.74;out.push({d:p,bang});}}return out;})();

// 머리 모양마다: 묶는 곳(tie), 길이, 곱슬, 부피
const STYLE={
  long:{len:p=>p.z<-.2?2.55:2.2,kMin:.015},
  wavy:{len:p=>p.z<-.2?2.45:2.1,curl:.11,wave:1,kMin:.05},
  curly:{len:p=>p.z<-.2?2.0:1.75,curl:.14,helix:1,vol:.18,kMin:.11},
  bob:{len:'bob',kMin:.05,vol:.06},
  pony:{tie:[[0,.5,-1]],tail:2.1,tailDir:[0,-.15,-1],kMin:.02},
  twin:{tie:[[-1,.3,-.3],[1,.3,-.3]],tail:1.8,tailDir:[.7,-.3,-.3],kMin:.02},
  bun:{tie:[[0,.86,-.5]],tail:0,bun:.5},
  buns:{tie:[[-.58,.78,-.22],[.58,.78,-.22]],tail:0,bun:.36},
  braid:{tie:[[0,-.3,-1]],tail:0,braid:1.9}
};
export const STYLE_KEYS=Object.keys(STYLE);
const tmpA=new V3(),tmpB=new V3(),tmpC=new V3(),DOWN=new V3(0,-1,0);

class Hair{
  constructor(doll,lite){
    this.doll=doll;this.lite=lite;this.group=new THREE.Group();this.strands=[];this.wet=0;this.tieMeshes=[];
    this.mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.42,metalness:.05,map:hairStrandTex(),alphaTest:.45});
    this.capMat=new THREE.MeshStandardMaterial({color:'#fff',roughness:.5,map:hairStrandTex(true)});
  }
  baseColorAt(i,n,key){if(key==='rainbow')return RAINBOW[Math.floor(i/n*RAINBOW.length)%RAINBOW.length];return HAIR_HEX[key]||key;}
  build(st){
    this.dispose();this.style=st.style;const S=STYLE[st.style]||STYLE.long;this.S=S;
    const ties=(S.tie||[]).map(t=>new V3(...t).normalize());
    this.ties=ties;
    const list=[];
    ROOTS.forEach((r,idx)=>{
      const d=r.d;const s={d,bang:r.bang,idx,ph:rand(0,6.28),seed:rand(-1,1),rnd:new V3(rand(-1,1),rand(-1,1),rand(-1,1)),curl:S.curl||0,dyed:null};
      if(r.bang){s.kind='bang';s.len=this.bangLen(d);}
      else if(ties.length){let ti=0;if(ties.length===2)ti=d.x<0?0:1;s.kind='tied';s.tie=ties[ti];s.ti=ti;s.len=S.tail||0;}
      else{s.kind='free';s.len=S.len==='bob'?this.bobLen(d):S.len(d);}
      s.len*=s.kind==='bang'?rand(.9,1.05):rand(.92,1.08);s.len0=s.len;list.push(s);
    });
    this.strands=list;
    const n=list.length;
    this.pos=new Float32Array(n*NPT*3);this.prev=new Float32Array(n*NPT*3);this.tgt=new Float32Array(n*NPT*3);this.seg=new Float32Array(n*NPT);this.kk=new Float32Array(n*NPT);this.pin=new Uint8Array(n*NPT);
    list.forEach((s,i)=>{this.computeTarget(i);});
    this.pos.set(this.tgt);this.prev.set(this.tgt);
    this.buildMesh();this.buildCap(st);this.buildExtras(st);
    this.setColor(st.hair,true);
    for(let k=0;k<(this.lite?25:50);k++)this.step();
    this.updateMesh();
  }
  bangLen(d){return clamp((Math.asin(clamp(d.y,-1,1))-Math.asin(.3))*1.06,.25,1.2);}
  bobLen(d){return clamp((Math.asin(clamp(d.y,-1,1))+.25)*1.06+.55,.5,2.2);}
  // 목표 모양 계산 (인형 기준 좌표)
  computeTarget(i){
    const s=this.strands[i],S=this.S,T=this.tgt,o=i*NPT,curlK=1-this.wet*.85;
    const vol=(S.vol||0)*(1-this.wet*.6);
    const pts=[];let p=s.d.clone().multiplyScalar(1.02);pts.push(p.clone());
    let kRoot=.35,kMin=S.kMin||.03,pinN=1;
    if(s.kind==='tied'){
      const tie=s.tie||this.ties[0];const m=(S.tail>0)?5:NSEG;pinN=m+1;
      const a=s.d.clone(),b=(tie||s.d).clone();
      for(let k=1;k<=m;k++){const t=k/m;const q=a.clone().lerp(b,t).normalize().multiplyScalar(1.03+.02*Math.sin(t*Math.PI));pts.push(q);}
      if(S.tail>0){
        const L=s.len,seg=L/(NSEG-m);const dir=new V3(...S.tailDir);if(this.ties.length===2)dir.x*=(s.ti===0?-1:1);dir.normalize();
        const spread=s.rnd.clone().multiplyScalar(.16);let q=pts[pts.length-1].clone();
        for(let k=1;k<=NSEG-m;k++){dir.lerp(DOWN,.28).normalize();q=q.clone().addScaledVector(dir,seg).addScaledVector(spread,Math.min(1,k/3)*.9/(NSEG-m)*3);
          if(q.length()<1.07)q.setLength(1.07);pts.push(q);}
      }
    }else{
      const isBang=s.kind==='bang';const L=s.len,seg=L/NSEG;
      const bias=isBang?new V3(s.d.x*.25,0,.55):new V3(s.d.x*.15+Math.sign(s.d.x)*.65*Math.max(0,s.d.z),0,-.28);
      let dir=null,onHead=true;
      for(let k=1;k<=NSEG;k++){
        const n=p.clone().normalize();
        if(onHead){
          const want=DOWN.clone().add(bias);const g=want.addScaledVector(n,-want.dot(n));
          if(g.lengthSq()<.004)g.set(n.x,0,n.z-.3);g.normalize();dir=g;
          p.addScaledVector(g,seg);p.setLength(1.04+vol*k/NSEG+(isBang?.02:0));
          if(!isBang&&p.y<-.12)onHead=false;
          if(isBang&&p.y<-.45)onHead=false;
        }else{
          dir.lerp(DOWN,.45).normalize();p.addScaledVector(dir,seg);
          if(p.length()<1.06+vol)p.setLength(1.06+vol);
          // 어깨와 몸통 바깥으로
          const gy=HY+p.y;if(gy<1.75&&gy>.7){const rr=Math.hypot(p.x,p.z),mr=gy>1.4?.5:.44;if(rr<mr+vol){const f=(mr+vol)/Math.max(rr,.01);p.x*=f;p.z*=f;}}
        }
        if(!isBang&&p.z>0&&p.y<.45&&p.y>-1.4&&Math.abs(p.x)<.98){const t=clamp((.45-p.y)/.35,0,1);p.x=lerp(p.x,(Math.sign(p.x)||Math.sign(s.d.x)||1)*.98,t);}
        pts.push(p.clone());
      }
    }
    // 웨이브·곱슬
    const curl=s.curl*curlK;
    if(curl>0.005){let start=s.kind==='tied'?(S.tail>0?6:NPT):3;if(s.kind!=='tied'){while(start<NSEG&&pts[start].y>-.1)start++;}
      for(let k=Math.max(1,start);k<=NSEG;k++){const a=pts[Math.min(k+1,NSEG)].clone().sub(pts[k-1]).normalize();const out=pts[k].clone().normalize();const side=a.clone().cross(out).normalize();
        const amp=curl*Math.min(1,(k-start+1)/3);const ph=k*(S.helix?1.7:1.25)+s.ph;
        if(S.helix||s.curl>.16){pts[k].addScaledVector(side,Math.cos(ph)*amp).addScaledVector(out,Math.sin(ph)*amp*.7);}else pts[k].addScaledVector(side,Math.sin(ph)*amp);}
    }
    for(let k=0;k<NPT;k++){const q=pts[k];T[(o+k)*3]=q.x;T[(o+k)*3+1]=q.y+HY;T[(o+k)*3+2]=q.z;
      this.pin[o+k]=k<pinN?1:0;const t=k/NSEG;this.kk[o+k]=kRoot*(1-t)*(1-t)+kMin+(curl>.1?.08:0);
      this.seg[o+k]=k?pts[k].distanceTo(pts[k-1]):0;}
  }
  freeStart(i){const s=this.strands[i];if(s.kind==='tied')return this.S.tail>0?6:NPT;if(this.S.bun||this.S.braid)return NPT;return 1;}
  step(inertia){
    const P=this.pos,Q=this.prev,T=this.tgt,n=this.strands.length,damp=.93,g=.0032*(1+this.wet*.5);
    const W=this.wind;
    for(let i=0;i<n;i++){const o=i*NPT;
      for(let k=0;k<NPT;k++){const j=(o+k)*3;
        if(this.pin[o+k]){P[j]=T[j];P[j+1]=T[j+1];P[j+2]=T[j+2];Q[j]=P[j];Q[j+1]=P[j+1];Q[j+2]=P[j+2];continue;}
        let vx=(P[j]-Q[j])*damp,vy=(P[j+1]-Q[j+1])*damp,vz=(P[j+2]-Q[j+2])*damp;
        Q[j]=P[j];Q[j+1]=P[j+1];Q[j+2]=P[j+2];
        const kk=this.kk[o+k];
        P[j]+=vx+(T[j]-P[j])*kk;P[j+1]+=vy-g+(T[j+1]-P[j+1])*kk;P[j+2]+=vz+(T[j+2]-P[j+2])*kk;
        if(W){const dx=P[j]-W.p.x,dy=P[j+1]-W.p.y,dz=P[j+2]-W.p.z,d2=dx*dx+dy*dy+dz*dz;if(d2<W.r*W.r){const f=(1-Math.sqrt(d2)/W.r)*W.s;P[j]+=W.d.x*f+rand(-1,1)*f*.4;P[j+1]+=W.d.y*f+rand(-1,1)*f*.4;P[j+2]+=W.d.z*f+rand(-1,1)*f*.4;}}
      }
      // 앞 마디를 따라가기 + 충돌
      for(let k=1;k<NPT;k++){if(this.pin[o+k])continue;const j=(o+k)*3,h=j-3;
        let dx=P[j]-P[h],dy=P[j+1]-P[h+1],dz=P[j+2]-P[h+2];const d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6,L=this.seg[o+k]/d;
        P[j]=P[h]+dx*L;P[j+1]=P[h+1]+dy*L;P[j+2]=P[h+2]+dz*L;
        // 머리
        dx=P[j];dy=P[j+1]-HY;dz=P[j+2];let r=Math.sqrt(dx*dx+dy*dy+dz*dz);if(r<1.05){const f=1.05/r;P[j]=dx*f;P[j+1]=HY+dy*f;P[j+2]=dz*f;}
        // 몸통
        const y=P[j+1];if(y<1.72&&y>.6){const rr=Math.hypot(P[j],P[j+2]),mr=y>1.4?.46:this.doll.bodyR(y);if(rr<mr){const f=mr/Math.max(rr,1e-4);P[j]*=f;P[j+2]*=f;}}
        if(P[j+1]<.03)P[j+1]=.03;
      }
    }
  }
  inertia(dYaw,dY){
    if(!dYaw&&!dY)return;const c=Math.cos(-dYaw*.85),s=Math.sin(-dYaw*.85),P=this.pos,Q=this.prev;
    for(let i=0;i<P.length;i+=3){if(this.pin[i/3])continue;
      for(const A of [P,Q]){const x=A[i],z=A[i+2];A[i]=x*c-z*s;A[i+2]=x*s+z*c;A[i+1]-=dY*.9;}}
  }
  buildMesh(){
    const n=this.strands.length,vc=n*NPT*2;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(vc*3),3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(vc*3),3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(vc*3),3));
    const uv=new Float32Array(vc*2);const idx=[];
    for(let i=0;i<n;i++){for(let k=0;k<NPT;k++){const v=(i*NPT+k)*2;uv[v*2]=0;uv[v*2+1]=k/NSEG*1.5;uv[v*2+2]=1;uv[v*2+3]=k/NSEG*1.5;
        if(k<NSEG){idx.push(v,v+1,v+2,v+1,v+3,v+2);}}}
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(idx);
    geo.boundingSphere=new THREE.Sphere(new V3(0,HY-.5,0),4.5);
    this.mesh=new THREE.Mesh(geo,this.mat);this.mesh.castShadow=true;this.mesh.receiveShadow=!this.lite;this.mesh.frustumCulled=false;this.mesh.name='hair';
    this.group.add(this.mesh);
  }
  updateMesh(){
    const P=this.pos,n=this.strands.length,pa=this.mesh.geometry.attributes.position.array,na=this.mesh.geometry.attributes.normal.array;
    for(let i=0;i<n;i++){const s=this.strands[i],o=i*NPT,w0=s.kind==='bang'?.3:(s.kind==='tied'&&this.S.tail>0)?.3:.36;
      const vis=s.braidHide?0:1,tail=s.kind==='tied'&&this.S.tail>0,pinned=s.kind==='tied';
      for(let k=0;k<NPT;k++){const j=(o+k)*3,a=Math.max(k-1,0),b=Math.min(k+1,NSEG);
        const tx=P[(o+b)*3]-P[(o+a)*3],ty=P[(o+b)*3+1]-P[(o+a)*3+1],tz=P[(o+b)*3+2]-P[(o+a)*3+2];
        let ox,oy,oz;
        if(tail&&k>=6){const r=s.rnd,tl=Math.hypot(tx,ty,tz)||1,d=(r.x*tx+r.y*ty+r.z*tz)/tl;ox=r.x-tx/tl*d;oy=r.y-ty/tl*d;oz=r.z-tz/tl*d;}
        else{const cy=clamp(P[j+1],1.1,HY);ox=P[j];oy=P[j+1]-cy;oz=P[j+2];}
        let ol=Math.hypot(ox,oy,oz)||1;ox/=ol;oy/=ol;oz/=ol;
        let sx=ty*oz-tz*oy,sy=tz*ox-tx*oz,sz=tx*oy-ty*ox;const sl=Math.hypot(sx,sy,sz)||1;
        const t=k/NSEG,w=w0*(pinned&&k<6?1:(1-t*(s.kind==='bang'?.75:.55))*(t<.08?.8+t*2.5:1))*vis*.5;sx*=w/sl;sy*=w/sl;sz*=w/sl;
        const v=(o+k)*2*3;pa[v]=P[j]-sx;pa[v+1]=P[j+1]-sy;pa[v+2]=P[j+2]-sz;pa[v+3]=P[j]+sx;pa[v+4]=P[j+1]+sy;pa[v+5]=P[j+2]+sz;
        na[v]=na[v+3]=ox;na[v+1]=na[v+4]=oy;na[v+2]=na[v+5]=oz;}
    }
    this.mesh.geometry.attributes.position.needsUpdate=true;this.mesh.geometry.attributes.normal.needsUpdate=true;
    if(this.braid)this.updateBraid();
  }
  setColor(key,reset){
    this.key=key;const n=this.strands.length,ca=this.mesh.geometry.attributes.color.array,c=new THREE.Color(),wetK=1-this.wet*.35;
    if(reset)this.strands.forEach(s=>s.dyed=null);
    for(let i=0;i<n;i++){const s=this.strands[i];c.set(s.dyed||this.baseColorAt(i%37,37,key));const var_=1+s.seed*.06;
      for(let k=0;k<NPT;k++){const t=k/NSEG,f=(.86+.26*Math.min(1,t*2.2))*var_*wetK;const v=(i*NPT+k)*6;
        ca[v]=ca[v+3]=c.r*f;ca[v+1]=ca[v+4]=c.g*f;ca[v+2]=ca[v+5]=c.b*f;}}
    this.mesh.geometry.attributes.color.needsUpdate=true;
    const base=new THREE.Color(key==='rainbow'?'#f0a8c8':(HAIR_HEX[key]||key)).multiplyScalar(.85*wetK);
    this.capMat.color.copy(base);
    if(this.extraMat)this.extraMat.color.copy(base).multiplyScalar(1.1);
  }
  buildCap(st){
    const g=new THREE.SphereGeometry(1.025,64,40).toNonIndexed();const p=g.attributes.position,keep=[],uv=g.attributes.uv,kuv=[];
    for(let t=0;t<p.count;t+=3){let cx=0,cy=0,cz=0;for(let k=0;k<3;k++){cx+=p.getX(t+k);cy+=p.getY(t+k);cz+=p.getZ(t+k);}const c=new V3(cx,cy,cz).normalize();
      if(c.y>scalpLimit(c)-.02)for(let k=0;k<3;k++){keep.push(p.getX(t+k),p.getY(t+k),p.getZ(t+k));kuv.push(uv.getX(t+k)*6,uv.getY(t+k)*3);}}
    const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(keep,3));ng.setAttribute('uv',new THREE.Float32BufferAttribute(kuv,2));ng.computeVertexNormals();
    this.cap=new THREE.Mesh(ng,this.capMat);this.cap.position.y=HY;this.cap.name='hair';this.cap.castShadow=true;this.group.add(this.cap);
  }
  buildExtras(st){
    const S=this.S;this.extraMat=new THREE.MeshStandardMaterial({color:'#fff',roughness:.45,map:hairStrandTex(true)});
    const tieMat=plastic('#ff6fae');
    if(S.bun){for(const t of this.ties){const b=new THREE.Mesh(new THREE.SphereGeometry(S.bun,32,24),this.extraMat);b.position.copy(t).multiplyScalar(1+S.bun*.62);b.position.y+=HY;b.name='hair';b.castShadow=true;
        b.geometry.attributes.uv.array.forEach((v,i,a)=>{a[i]=v*(i%2?2:5);});this.group.add(b);
        const r=new THREE.Mesh(new THREE.TorusGeometry(S.bun*.62,.06,10,28),tieMat);r.position.copy(t).multiplyScalar(1.08);r.position.y+=HY;r.lookAt(t.clone().multiplyScalar(5).add(HEAD_C));this.group.add(r);}}
    else if(this.ties.length){for(const t of this.ties){const r=new THREE.Mesh(new THREE.TorusGeometry(.12,.055,10,24),tieMat);r.position.copy(t).multiplyScalar(1.06);r.position.y+=HY;r.lookAt(t.clone().multiplyScalar(5).add(HEAD_C));r.castShadow=true;this.group.add(r);}}
    if(S.braid){this.braid={len:S.braid,len0:S.braid,n:12};this.braidP=[];this.braidQ=[];const t=this.ties[0];
      for(let k=0;k<this.braid.n;k++){const q=new V3(t.x*1.06,HY+t.y*1.06-k*S.braid/this.braid.n,t.z*1.06-.08-k*.02);this.braidP.push(q.clone());this.braidQ.push(q.clone());}
      this.braidMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.15,18,12),this.extraMat,this.braid.n*2);this.braidMesh.castShadow=true;this.braidMesh.name='hair';this.braidMesh.frustumCulled=false;this.group.add(this.braidMesh);
      const r=new THREE.Mesh(new THREE.TorusGeometry(.1,.045,10,24),tieMat);this.braidTie=r;this.group.add(r);}
  }
  stepBraid(){
    const B=this.braid;if(!B)return;const P=this.braidP,Q=this.braidQ,seg=B.len/B.n,t=this.ties[0];
    P[0].set(t.x*1.06,HY+t.y*1.06,t.z*1.06);
    for(let k=1;k<B.n;k++){const v=P[k].clone().sub(Q[k]).multiplyScalar(.93);Q[k].copy(P[k]);P[k].add(v);P[k].y-=.004;P[k].z-=.0015;
      const d=P[k].clone().sub(P[k-1]);d.setLength(seg);P[k].copy(P[k-1]).add(d);
      const h=P[k].clone().sub(HEAD_C);if(h.length()<1.08){h.setLength(1.08);P[k].copy(HEAD_C).add(h);}
      if(P[k].y<1.72&&P[k].y>.6){const rr=Math.hypot(P[k].x,P[k].z),mr=P[k].y>1.4?.46:this.doll.bodyR(P[k].y)+.05;if(rr<mr){P[k].x*=mr/rr;P[k].z*=mr/rr;}}}
  }
  updateBraid(){
    const B=this.braid,P=this.braidP,m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new V3();
    let c=0;for(let k=0;k<B.n;k++){const a=P[Math.max(0,k-1)],b=P[Math.min(B.n-1,k+1)],dir=b.clone().sub(a).normalize();
      for(const side of [-1,1]){const up=new V3(0,0,1);const right=dir.clone().cross(up).normalize();q.setFromUnitVectors(new V3(0,1,0),dir);
        const tilt=new THREE.Quaternion().setFromAxisAngle(new V3(0,0,1),side*.5);q.multiply(tilt);
        const pos=P[k].clone().addScaledVector(right,side*.07*(k%2?1:-1)).addScaledVector(dir,side*.04);const w=1-k/B.n*.45;sc.set(.8*w,1.15*w*(B.len/B.len0*.4+.6),.7*w);
        m.compose(pos,q,sc);this.braidMesh.setMatrixAt(c++,m);}}
    this.braidMesh.instanceMatrix.needsUpdate=true;
    this.braidTie.position.copy(P[B.n-1]).lerp(P[B.n-2],.3);this.braidTie.lookAt(P[B.n-2]);
  }
  setWet(w){
    const changed=Math.abs(w-this.wet)>.04||w===0||w===1;this.wet=w;if(!changed)return;
    for(let i=0;i<this.strands.length;i++)this.computeTarget(i);this.setColor(this.key);
  }
  dispose(){if(!this.group)return;this.group.traverse(o=>{if(o.geometry)o.geometry.dispose();});this.group.clear();this.braid=null;}
}

/* ========== 드레스 ========== */
export const DRESS_SHAPES={ballgown:'볼가운',aline:'A라인',tutu:'튜튜',tiered:'2단 프릴',puff:'퍼프 소매',idol:'아이돌'};
// 치마 옆모습: [반지름, 높이] (허리 → 밑단), wave: 밑단 물결
const SKIRT={
  ballgown:{p:[[.3,1.26],[.45,1.17],[.7,.95],[.92,.65],[1.04,.38],[1.06,.3]],wave:[10,.035]},
  aline:{p:[[.3,1.26],[.4,1.05],[.55,.8],[.7,.55],[.72,.5]],wave:[8,.015]},
  tutu:{p:[[.3,1.26],[.42,1.16],[.7,1.02],[.86,.92],[.88,.88]],wave:[16,.06],layers:2},
  tiered:{p:[[.3,1.26],[.44,1.08],[.62,.86],[.64,.82]],wave:[9,.03],tier2:{p:[[.5,.95],[.68,.72],[.86,.46],[.88,.42]],wave:[11,.035]}},
  puff:{p:[[.3,1.26],[.56,1.14],[.76,.92],[.8,.72],[.72,.55],[.66,.52]],wave:[8,.02],puff:1},
  idol:{p:[[.3,1.23],[.42,1.1],[.56,.94],[.57,.92]],wave:[14,.03],idol:1}
};
function latheMod(profile,wave,seg=64){
  const pts=[];const prof=profile;const rows=[];
  // 프로필을 촘촘히
  for(let i=0;i<prof.length-1;i++){const a=prof[i],b=prof[i+1];const n=4;for(let k=0;k<n;k++){const t=k/n;rows.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)]);}}
  rows.push(prof[prof.length-1]);
  const pos=[],uv=[],idx=[];const R=rows.length;
  for(let r=0;r<R;r++){const [rad,y]=rows[r];const t=r/(R-1);
    for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2;const w=wave?1+Math.sin(a*wave[0])*wave[1]*t*t/ (rad||1)*1.5:1;
      pos.push(Math.sin(a)*rad*w,y,Math.cos(a)*rad*w);uv.push(j/seg,1-t);}}
  for(let r=0;r<R-1;r++)for(let j=0;j<seg;j++){const a=r*(seg+1)+j,b=a+seg+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function patternCanvas(color,pattern,w=512,h=256,tile=64){
  const c=mkCanvas(w,h),g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,shade(color,.18));gr.addColorStop(1,shade(color,-.06));g.fillStyle=gr;g.fillRect(0,0,w,h);
  const mot=pattern;const light=shade(color,.75),dark=shade(color,-.25);
  let seed=3;const r=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};
  for(let y=tile/2,row=0;y<h+tile;y+=tile,row++)for(let x=(row%2?tile/2:0)+tile/2;x<w+tile;x+=tile){
    g.save();g.translate(x%w,y);
    if(mot==='hearts'){g.fillStyle=light;g.fill(new Path2D(heartD(0,0,tile*.2)));}
    else if(mot==='stars'){g.fillStyle='#fff6b0';g.fill(new Path2D(starD(0,0,tile*.24,tile*.1)));}
    else if(mot==='dots'){g.fillStyle=light;g.beginPath();g.arc(0,0,tile*.15,0,7);g.fill();}
    else if(mot==='wave'){g.strokeStyle=light;g.lineWidth=tile*.09;g.beginPath();g.moveTo(-tile/2,0);g.bezierCurveTo(-tile/4,-tile*.25,tile/4,tile*.25,tile/2,0);g.stroke();}
    else if(mot==='snow'){g.strokeStyle='#fff';g.lineWidth=tile*.06;g.lineCap='round';g.stroke(new Path2D(snowD(0,0,tile*.24)));}
    else if(mot==='glitter'){for(let k=0;k<4;k++){g.fillStyle=k%2?'#fff':'#fff2a0';sparkle2D(g,(r()-.5)*tile,(r()-.5)*tile,1.5+r()*3);}}
    g.restore();}
  if(mot==='wave'){/* 줄무늬 연결 */}
  return c;
}
function dressMat(st){
  const c=patternCanvas(st.dress.color,st.dress.pattern);const t=canvasTex(c,true);t.repeat.set(2,2);
  return new THREE.MeshPhysicalMaterial({color:'#fff',map:t,roughness:.5,sheen:1,sheenRoughness:.35,sheenColor:new THREE.Color(shade(st.dress.color,.6)),side:THREE.DoubleSide,
    ...(st.dress.pattern==='glitter'?{iridescence:.5,clearcoat:.4}:{})});
}

/* ========== 인형 ========== */
export class Doll{
  constructor(st,opt={}){
    this.lite=!!opt.lite;this.st=st;
    this.group=new THREE.Group();this.spin=new THREE.Group();this.group.add(this.spin);
    this.head=new THREE.Group();this.head.position.y=HY;this.spin.add(this.head);
    this.body=new THREE.Group();this.spin.add(this.body);
    this.decoG=new THREE.Group();this.head.add(this.decoG);
    this.skinMat=new THREE.MeshPhysicalMaterial({color:st.skin,roughness:.55,sheen:.6,sheenColor:new THREE.Color('#ffd0d8'),sheenRoughness:.6});
    // 얼굴
    const res=this.lite?512:FW;this.faceC=mkCanvas(res,res);this.faceG=this.faceC.getContext('2d');if(this.lite)this.faceG.scale(.5,.5);
    this.mk=this.lite?null:mkCanvas(FW,FW);this.mkG=this.mk&&this.mk.getContext('2d');
    this.faceTex=canvasTex(this.faceC);
    this.faceMat=new THREE.MeshPhysicalMaterial({map:this.faceTex,roughness:.5,sheen:.6,sheenColor:new THREE.Color('#ffd0d8'),sheenRoughness:.6});
    const fg=new THREE.SphereGeometry(1,72,54,0,Math.PI),pa=fg.attributes.position,ua=fg.attributes.uv;
    for(let i=0;i<pa.count;i++){ua.setXY(i,(pa.getX(i)+1)/2,(pa.getY(i)+1)/2);}
    this.face=new THREE.Mesh(fg,this.faceMat);this.face.name='face';
    this.back=new THREE.Mesh(new THREE.SphereGeometry(1,72,54,Math.PI,Math.PI),this.skinMat);this.back.name='head';
    const nose=new THREE.Mesh(new THREE.SphereGeometry(.07,16,12),this.skinMat);nose.position.set(0,-.3,.985);nose.scale.set(1.1,.8,.6);
    for(const m of [this.face,this.back,nose]){m.castShadow=true;m.receiveShadow=!this.lite;this.head.add(m);}
    for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),this.skinMat);e.position.set(s*.98,-.12,0);e.scale.set(.5,1,.8);this.head.add(e);}
    this.hair=new Hair(this,this.lite);this.spin.add(this.hair.group);
    this.foam=null;this.blinkT=rand(2,4);this.closed=false;
    this.build(st);
  }
  build(st){this.st=st;this.skinMat.color.set(st.skin);this.buildBody();this.hair.build(st);this.redrawFace();this.buildDeco();}
  bodyR(y){const sk=SKIRT[this.st.dress.shape]||SKIRT.aline;const p=sk.p;if(y>p[0][1])return .34;for(let i=0;i<p.length-1;i++){if(y<=p[i][1]&&y>=p[i+1][1]){const t=(p[i][1]-y)/(p[i][1]-p[i+1][1]);return lerp(p[i][0],p[i+1][0],t)+.04;}}return .2;}
  redrawFace(){
    const st=this.st;const g=this.faceG;
    drawFace(g,{...st,browColor:st.hair==='rainbow'?'#b07a9a':(HAIR_HEX[st.hair]||'#7a4a2e'),stickers:st.stickers},this.mk,{closed:this.closed,hint:this.hint,hintT:this.hintT});
    this.faceTex.needsUpdate=true;this.faceDirty=false;
  }
  setSkin(c){this.st.skin=c;this.skinMat.color.set(c);this.faceDirty=true;}
  buildBody(){
    const B=this.body;B.traverse(o=>{if(o.geometry)o.geometry.dispose();});B.clear();
    const st=this.st,sk=SKIRT[st.dress.shape]||SKIRT.aline,dm=dressMat(st),skin=this.skinMat;this.dressMat=dm;
    const add=(m,name='body')=>{m.castShadow=true;m.receiveShadow=!this.lite;m.name=name;B.add(m);return m;};
    // 목, 팔, 다리
    const neck=add(new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.3,16),skin));neck.position.y=1.64;
    const legL=sk.idol?.62:.75;
    for(const s of [-1,1]){
      const leg=add(new THREE.Mesh(new THREE.CapsuleGeometry(.115,legL,6,14),skin));leg.position.set(s*.16,.15+legL/2,0);
      // 구두 / 부츠
      const shoeM=plastic(st.shoes);
      const shoe=add(new THREE.Mesh(new THREE.SphereGeometry(.16,20,14),shoeM));shoe.position.set(s*.16,.08,.07);shoe.scale.set(.95,.6,1.45);
      if(st.boots){const bt=add(new THREE.Mesh(new THREE.CylinderGeometry(.14,.13,.56,18),shoeM));bt.position.set(s*.16,.36,0);}
      else{const bw=add(new THREE.Mesh(new THREE.TorusGeometry(.05,.022,8,16),plastic('#fff')));bw.position.set(s*.16,.15,.24);}
      const arm=add(new THREE.Mesh(new THREE.CapsuleGeometry(.085,.42,6,12),skin));arm.position.set(s*.47,1.27,.02);arm.rotation.z=s*.38;
      const hand=add(new THREE.Mesh(new THREE.SphereGeometry(.1,16,12),skin));hand.position.set(s*.565,1.02,.04);
      if(s===1){this.armR=arm;this.handR=hand;}else{this.armL=arm;this.handL=hand;}
    }
    // 윗옷
    const LM=(p,w,seg)=>new THREE.Mesh(latheMod(p,w,seg),dm);
    add(LM([[.12,1.66],[.27,1.6],[.33,1.5],[.31,1.36],[.28,1.25]],null,48),'dress');
    add(LM(sk.p,sk.wave),'dress');
    if(sk.layers){add(LM(sk.p.map(([r,y])=>[r*.86,y-.06]),[13,.05]),'dress');const p=add(LM(sk.p.map(([r,y])=>[r*1.0,y+.02]),[16,.06]),'dress');p.material=new THREE.MeshPhysicalMaterial({color:shade(st.dress.color,.55),transparent:true,opacity:.55,side:THREE.DoubleSide,roughness:.4,sheen:1});p.scale.set(1.04,1,1.04);}
    if(sk.tier2){add(LM(sk.tier2.p,sk.tier2.wave),'dress');}
    // 허리 리본띠
    const belt=add(new THREE.Mesh(new THREE.TorusGeometry(.3,.035,8,40),satin(shade(st.dress.color,-.15))),'dress');belt.rotation.x=Math.PI/2;belt.position.y=1.26;
    const bw=makeItem('bow');bw.scale.setScalar(.75);bw.position.set(0,1.27,.31);B.add(bw);
    // 소매
    if(sk.puff||st.dress.shape==='ballgown'){for(const s of [-1,1]){const p=add(new THREE.Mesh(new THREE.SphereGeometry(.17,20,14),dm),'dress');p.position.set(s*.36,1.5,0);p.scale.set(1,.85,1);}}
    else if(sk.idol){for(const s of [-1,1]){const p=add(new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.26,16),dm),'dress');p.position.set(s*.42,1.42,.01);p.rotation.z=s*.38;}
      const col=add(new THREE.Mesh(new THREE.TorusGeometry(.2,.04,8,30),plastic('#ffffff')),'dress');col.rotation.x=Math.PI/2;col.position.y=1.6;}
    else{for(const s of [-1,1]){const p=add(new THREE.Mesh(new THREE.SphereGeometry(.12,16,12),dm),'dress');p.position.set(s*.36,1.5,0);}}
    // 목걸이
    this.buildNecklace();this.buildWand();
  }
  buildNecklace(){
    if(this.neckG){this.body.remove(this.neckG);}const st=this.st;const g=new THREE.Group();this.neckG=g;this.body.add(g);
    const n=makeNecklace(st.necklace);if(n){n.position.set(0,1.56,0);g.add(n);}
  }
  buildWand(){
    if(this.wandG){this.handR&&this.body.remove(this.wandG);}const w=makeWand(this.st.wand);this.wandG=w||new THREE.Group();
    this.wandG.position.set(.6,1.0,.1);this.wandG.rotation.set(.35,0,-.35);this.body.add(this.wandG);
  }
  buildDeco(){
    const G=this.decoG;G.clear();
    (this.st.deco||[]).forEach((d,i)=>{const m=makeItem(d.t);m.scale.setScalar(d.s);const p=new V3(...d.p);m.position.copy(p);
      if(d.t==='crown'){m.position.set(0,d.p[1],d.p[2]);m.rotation.x=-.12;}
      else if(d.t==='tiara'){m.position.set(0,d.p[1],d.p[2]);m.rotation.x=-.5;}
      else{const n=p.clone().normalize();m.quaternion.setFromUnitVectors(new V3(0,0,1),n);m.rotateZ((d.r||0)*Math.PI/180);}
      m.userData.deco=i;m.traverse(o=>{o.userData.deco=i;});G.add(m);});
  }
  update(dt,inertia){
    if(!this.lite){
      if(inertia)this.hair.inertia(inertia.yaw,inertia.y);
      this.hair.step();this.hair.stepBraid();this.hair.updateMesh();
      this.blinkT-=dt;if(this.blinkT<0&&!this.closed){this.closed=true;this.faceDirty=true;this.blinkT=.13;}
      else if(this.closed&&this.blinkT<0){this.closed=false;this.faceDirty=true;this.blinkT=rand(2.5,5);}
      if(this.hint){this.hintT+=dt;this.faceDirty=true;if(this.hintT>2.8){this.hint=null;}}
      if(this.faceDirty)this.redrawFace();
      if(this.foam)this.updateFoam();
    }
  }
  /* 거품 */
  initFoam(){if(this.foam)return;const m=new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.15,transmission:0,transparent:true,opacity:.92,iridescence:1,iridescenceIOR:1.3,clearcoat:1,emissive:'#ffeef8',emissiveIntensity:.25});
    this.foamMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),m,220);this.foamMesh.count=0;this.foamMesh.frustumCulled=false;this.spin.add(this.foamMesh);this.foam=[];}
  addFoam(p){
    this.initFoam();if(this.foam.length>=220)return false;
    // 가장 가까운 머리카락 마디에 붙여요
    const P=this.hair.pos;let best=-1,bd=.36*.36;for(let j=0;j<P.length;j+=3){const dx=P[j]-p.x,dy=P[j+1]-p.y,dz=P[j+2]-p.z,d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;best=j;}}
    const off=best>=0?new V3(p.x-P[best],p.y-P[best+1],p.z-P[best+2]):p.clone();
    this.foam.push({j:best,off:off.add(new V3(rand(-.05,.05),rand(-.05,.05),rand(-.05,.05))),r:rand(.06,.13),ph:rand(0,6),grow:0});return true;
  }
  updateFoam(){
    const m=new THREE.Matrix4(),P=this.hair.pos,t=performance.now()/500;let c=0;
    for(const f of this.foam){f.grow=Math.min(1,f.grow+.12);const x=f.j>=0?P[f.j]+f.off.x:f.off.x,y=f.j>=0?P[f.j+1]+f.off.y:f.off.y,z=f.j>=0?P[f.j+2]+f.off.z:f.off.z;
      const r=f.r*f.grow*(1+Math.sin(t+f.ph)*.06);m.makeScale(r,r,r).setPosition(x,y,z);this.foamMesh.setMatrixAt(c++,m);}
    this.foamMesh.count=c;this.foamMesh.instanceMatrix.needsUpdate=true;
  }
  foamWorld(f){const P=this.hair.pos;return f.j>=0?new V3(P[f.j]+f.off.x,P[f.j+1]+f.off.y,P[f.j+2]+f.off.z):f.off.clone();}
  rinse(p,r=.42){if(!this.foam)return 0;const n=this.foam.length;this.foam=this.foam.filter(f=>this.foamWorld(f).distanceTo(p)>r);return n-this.foam.length;}
  clearFoam(){if(this.foam){this.foam=[];this.foamMesh.count=0;}}
  dispose(){this.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map&&o.material.map!==hairStrandTex()&&!o.material.map.isShared)o.material.map.dispose?.();});this.faceTex.dispose();}
}
function makeNecklace(k){
  if(!k||k==='none')return null;const g=new THREE.Group();
  const chainM=k==='pearl'?plastic('#fffaf0',{roughness:.2,iridescence:.4}):GOLD();
  if(k==='pearl'){for(let i=0;i<22;i++){const a=i/22*Math.PI*2;const b=new THREE.Mesh(new THREE.SphereGeometry(.032,12,8),chainM);b.position.set(Math.sin(a)*.25,-Math.max(0,Math.cos(a))*.06,Math.cos(a)*.25);g.add(b);}}
  else{const r=new THREE.Mesh(new THREE.TorusGeometry(.25,.012,6,40),chainM);r.rotation.x=Math.PI/2+.25;g.add(r);}
  let pend=null;
  if(k==='heart')pend=extrude(heartShape(.07),.03,plastic('#ff4f8b'));
  else if(k==='gem'){pend=new THREE.Mesh(new THREE.OctahedronGeometry(.07),gemMat('#7fd8ff'));pend.scale.y=1.3;}
  else if(k==='gold'){pend=extrude(starShape(.08,.035),.025,GOLD());}
  else if(k==='shell'){pend=new THREE.Group();for(let i=0;i<5;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(.025,.11,8),plastic('#ffd9c4'));c.position.y=.04;const h=new THREE.Group();h.add(c);h.rotation.z=(i-2)*.32;pend.add(h);}}
  if(pend){pend.position.set(0,-.08,.27);pend.traverse(o=>{o.castShadow=true;});g.add(pend);}
  g.traverse(o=>{o.castShadow=true;});return g;
}
function makeWand(k){
  if(!k||k==='none')return null;const g=new THREE.Group();
  if(k==='mic'){const h=new THREE.Mesh(new THREE.CylinderGeometry(.04,.03,.36,14),plastic('#3a2a4a'));h.position.y=.1;g.add(h);
    const b=new THREE.Mesh(new THREE.SphereGeometry(.085,18,14),new THREE.MeshStandardMaterial({color:'#d8d8e8',metalness:.8,roughness:.35}));b.position.y=.32;g.add(b);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.055,.015,8,20),plastic('#ff5fd2'));ring.rotation.x=Math.PI/2;ring.position.y=.26;g.add(ring);}
  else{const stick=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.6,10),plastic('#fff6fb'));stick.position.y=.2;g.add(stick);
    const rib=new THREE.Mesh(new THREE.TorusGeometry(.03,.012,6,12),plastic('#ff8cc6'));rib.rotation.x=Math.PI/2;rib.position.y=.42;g.add(rib);
    let top;
    if(k==='star')top=extrude(starShape(.15,.065),.04,plastic('#ffe066',{emissive:'#ffcc00',emissiveIntensity:.25}));
    else if(k==='heart')top=extrude(heartShape(.12),.04,plastic('#ff6fae'));
    else if(k==='moon')top=extrude(moonShape(.13),.04,plastic('#ffe066',{emissive:'#ffcc00',emissiveIntensity:.2}));
    else if(k==='snow'){top=makeItem('snowflake');top.scale.setScalar(.75);}
    if(top){top.position.y=.6;g.add(top);}}
  g.traverse(o=>{o.castShadow=true;});return g;
}

/* ========== 요정 친구 3D ========== */
export function makeFairy(key){
  const f=FAIRY[key];const g=new THREE.Group();const c1=f.c1,c2=f.c2;
  const fc=mkCanvas(256,256),x=fc.getContext('2d');x.fillStyle=c1;x.fillRect(0,0,256,256);
  for(const s of [-1,1]){const cx=128+s*44,cy=140;x.fillStyle='#3a2440';x.beginPath();x.ellipse(cx,cy,17,23,0,0,7);x.fill();x.fillStyle=c2;x.globalAlpha=.85;x.beginPath();x.ellipse(cx,cy+11,12,9,0,0,7);x.fill();x.globalAlpha=1;
    x.fillStyle='#fff';x.beginPath();x.arc(cx-6,cy-9,7,0,7);x.fill();x.beginPath();x.arc(cx+6,cy+11,3.5,0,7);x.fill();
    x.fillStyle='rgba(255,140,175,.7)';x.beginPath();x.ellipse(128+s*80,cy+26,15,9,0,0,7);x.fill();}
  x.strokeStyle='#3a2440';x.lineWidth=5;x.lineCap='round';x.beginPath();x.moveTo(114,172);x.quadraticCurveTo(121,182,128,173);x.quadraticCurveTo(135,182,142,172);x.stroke();
  const t=canvasTex(fc);const bm=new THREE.MeshPhysicalMaterial({color:c1,roughness:.4,clearcoat:.6,sheen:.5});
  const fg=new THREE.SphereGeometry(.42,40,30,0,Math.PI),pa=fg.attributes.position,ua=fg.attributes.uv;for(let i=0;i<pa.count;i++)ua.setXY(i,pa.getX(i)/.84+.5,pa.getY(i)/.84+.5);
  const front=new THREE.Mesh(fg,new THREE.MeshPhysicalMaterial({map:t,roughness:.4,clearcoat:.6}));const back=new THREE.Mesh(new THREE.SphereGeometry(.42,40,30,Math.PI,Math.PI),bm);
  const body=new THREE.Group();body.add(front,back);body.scale.set(1.08,1,1);g.add(body);
  const wm=new THREE.MeshPhysicalMaterial({color:'#ffffff',transparent:true,opacity:.75,side:THREE.DoubleSide,roughness:.2,iridescence:1,emissive:c2,emissiveIntensity:.08});
  const wings=new THREE.Group();g.add(wings);
  for(const s of [-1,1]){const w=new THREE.Mesh(new THREE.CircleGeometry(.3,24),wm);w.scale.set(1,.6,1);w.position.set(s*.42,.12,-.2);w.rotation.set(0,s*.7,s*.5);wings.add(w);
    const w2=new THREE.Mesh(new THREE.CircleGeometry(.17,20),wm);w2.scale.set(1,.6,1);w2.position.set(s*.36,-.12,-.18);w2.rotation.set(0,s*.7,-s*.3);wings.add(w2);
    const foot=new THREE.Mesh(new THREE.SphereGeometry(.1,14,10),bm);foot.position.set(s*.16,-.4,.05);foot.scale.set(1,.65,1.1);g.add(foot);
    const arm=new THREE.Mesh(new THREE.SphereGeometry(.08,12,10),bm);arm.position.set(s*.42,-.08,.08);g.add(arm);}
  const em={heart:()=>extrude(heartShape(.07),.03,plastic('#ff4f8b')),star:()=>extrude(starShape(.09,.04),.03,plastic('#ffd000')),
    moon:()=>extrude(moonShape(.07),.03,plastic('#ffc400')),drop:()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.06,12,10),plastic('#4fc0ff'));m.scale.y=1.3;return m;},
    twinkle:()=>extrude(starShape(.08,.025),.02,plastic('#ffb000')),snow:()=>{const m=makeItem('snowflake');m.scale.setScalar(.35);return m;}}[f.em]();
  em.position.set(0,.18,.43);g.add(em);
  const topM=plastic(c2);
  if(f.top==='ears'){for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.12,14,10),bm);e.scale.set(.6,1.7,.6);e.position.set(s*.2,.48,0);e.rotation.z=-s*.2;g.add(e);}}
  else if(f.top==='bubble'){[[-.15,.5,.1],[.06,.6,.13],[.22,.47,.08]].forEach(([a,b,r])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),new THREE.MeshPhysicalMaterial({color:'#e6fbff',transparent:true,opacity:.6,iridescence:1,roughness:.05}));m.position.set(a,b,0);g.add(m);});}
  else if(f.top==='bow'){const b=makeItem('bow');b.position.set(0,.46,0);b.scale.setScalar(.9);b.traverse(o=>{if(o.material)o.material=plastic('#b48cff');});g.add(b);}
  else if(f.top==='snow'){const s=makeItem('snowflake');s.position.set(0,.55,0);s.scale.setScalar(.8);g.add(s);}
  else{const top=f.top==='heart'?()=>extrude(heartShape(.07),.03,topM):f.top==='star'?()=>extrude(starShape(.1,.045),.03,plastic('#ffd000')):()=>makeItem('flower');
    for(const s of [-1,1]){const a=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.3,6),topM);a.position.set(s*.15,.5,0);a.rotation.z=-s*.4;g.add(a);
      const tp=top();tp.position.set(s*.22,.66,0);if(f.top==='flower')tp.scale.setScalar(.5);g.add(tp);}}
  g.traverse(o=>{o.castShadow=true;});
  g.userData={wings,ph:rand(0,6),key};return g;
}

/* ========== 엔진 ========== */
export const E={};
let renderer,scene,camera,host=null,ground,ray=new THREE.Raycaster(),lastT=performance.now();
let doll=null,yaw=0,yawV=0,lastYaw=0,lastY=0,view={t:new V3(0,1.8,0),d:9,tilt:.06},camT=new V3(0,1.8,0),camD=9,camTilt=.06;
let fairies=new THREE.Group(),spots=new THREE.Group(),dance=null,parts=[],partsMesh={},clip=[],clipMesh;
const PAD=new V3();
E.THREE=THREE;
E.init=()=>{
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.05;
  renderer.domElement.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none;display:block';
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(30,1,.1,100);
  scene.environment=makeEnv();scene.environmentIntensity=.75;
  scene.add(new THREE.HemisphereLight('#fff6fb','#ffc8dc',.9));
  const key=new THREE.DirectionalLight('#fff4ec',2.2);key.position.set(-3,6,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-3,right:3,top:5,bottom:-1,near:1,far:20});key.shadow.bias=-.0004;key.shadow.normalBias=.025;key.shadow.radius=4;scene.add(key);
  const fill=new THREE.DirectionalLight('#e8e4ff',.7);fill.position.set(4,3,3);scene.add(fill);
  const rim=new THREE.DirectionalLight('#ffd6f0',1.2);rim.position.set(0,4,-5);scene.add(rim);
  ground=new THREE.Mesh(new THREE.CircleGeometry(3,40),new THREE.ShadowMaterial({opacity:.22}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  scene.add(fairies);scene.add(spots);fairies.visible=false;
  initParticles();
  renderer.setAnimationLoop(loop);
  addEventListener('resize',()=>host&&E.mount(host,true));
};
function makeEnv(){
  const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();
  const sg=new THREE.SphereGeometry(10,32,16);const cols=[];const p=sg.attributes.position;const top=new THREE.Color('#ffffff'),mid=new THREE.Color('#ffe2ef'),bot=new THREE.Color('#c98fb0');
  for(let i=0;i<p.count;i++){const y=p.getY(i)/10;const c=y>0?mid.clone().lerp(top,y):mid.clone().lerp(bot,-y);cols.push(c.r,c.g,c.b);}
  sg.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));es.add(new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  for(const [x,y,z,s] of [[-5,6,5,3],[5,4,4,2],[0,5,-6,3]]){const l=new THREE.Mesh(new THREE.PlaneGeometry(s,s),new THREE.MeshBasicMaterial({color:'#ffffff'}));l.position.set(x,y,z);l.lookAt(0,0,0);l.material.color.multiplyScalar(4);es.add(l);}
  const t=pm.fromScene(es,.03).texture;pm.dispose();return t;
}
E.mount=(h,keep)=>{
  if(!renderer)return;if(h!==host){h.appendChild(renderer.domElement);host=h;}
  const w=h.clientWidth,hh=h.clientHeight;if(!w||!hh)return;renderer.setSize(w,hh,false);camera.aspect=w/hh;camera.updateProjectionMatrix();
  if(!keep)snapCam();
};
E.host=()=>host;
const VIEWS={
  full:{t:[0,1.8,0],d:10.2,tilt:.05},
  head:{t:[0,2.15,0],d:6.6,tilt:.1},
  face:{t:[0,2.4,0],d:4.1,tilt:.04},
  dress:{t:[0,1.72,0],d:9.4,tilt:.08},
  card:{t:[0,2.25,0],d:5.6,tilt:.08},
  stage:{t:[0,1.85,0],d:10.4,tilt:.12},
  photo:{t:[0,1.9,0],d:10.0,tilt:.06},
  title:{t:[0,1.85,0],d:10.4,tilt:.04}
};
E.view=(k,instant)=>{const v=VIEWS[k];view={t:new V3(...v.t),d:v.d,tilt:v.tilt};if(instant)snapCam();};
function snapCam(){camT.copy(view.t);camD=view.d;camTilt=view.tilt;placeCam();}
function placeCam(){
  // 화면이 좁으면 조금 더 멀리
  const fitD=camD*Math.max(1,.75/camera.aspect);
  camera.position.set(0,camT.y+Math.sin(camTilt)*fitD,Math.cos(camTilt)*fitD);camera.lookAt(camT);
}
E.setDoll=st=>{if(doll){doll.group.removeFromParent();doll.dispose();}doll=new Doll(st);scene.add(doll.group);yaw=0;yawV=0;lastYaw=0;doll.spin.rotation.y=0;E.doll=doll;return doll;};
E.rebuild=(what)=>{if(!doll)return;if(what==='hair'){doll.hair.build(doll.st);doll.clearFoam();}else if(what==='body')doll.buildBody();else if(what==='face')doll.faceDirty=true;else if(what==='deco')doll.buildDeco();else if(what==='neck')doll.buildNecklace();else if(what==='wand')doll.buildWand();else doll.build(doll.st);};
E.rotate=(d)=>{yaw+=d;};
E.spinTo=(a)=>{yaw=a;};
E.yaw=()=>yaw;
E.faceFront=()=>{yaw=Math.round(yaw/(Math.PI*2))*Math.PI*2;};
E.fairies=(on,list)=>{fairies.clear();fairies.visible=on;if(!on)return;(list||[]).forEach(([k,x,y,z])=>{const f=makeFairy(k);f.position.set(x,y,z);f.userData.base=new V3(x,y,z);f.lookAt(0,y,9);fairies.add(f);});};
E.cheerFairies=(ms)=>{fairies.userData.cheer=performance.now()+ms;};
E.spots=(on)=>{spots.clear();if(!on)return;[['#ff5fd2',-2.2],['#5fd8ff',0],['#ffd54a',2.2]].forEach(([c,x])=>{const g=new THREE.ConeGeometry(1.3,7,32,1,true);g.translate(0,-3.5,0);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.set(x,7,-1.5);m.rotation.z=-x*.1;spots.add(m);});};
E.dance=(kind)=>{dance={t:0,kind};};
E.ground=on=>{ground.visible=on;};
function loop(){
  const nowT=performance.now(),dt=Math.min((nowT-lastT)/1000,.05);lastT=nowT;if(!host||!doll)return;
  // 카메라
  camT.lerp(view.t,.12);camD=lerp(camD,view.d,.12);camTilt=lerp(camTilt,view.tilt,.12);placeCam();
  // 회전과 춤
  let y=0;
  if(dance){dance.t+=dt;const t=dance.t;
    if(dance.kind==='spin'){const k=Math.min(1,t/1.6);yaw+=dt*Math.PI*2*1.25*Math.sin(k*Math.PI);y=Math.sin(Math.min(1,t/1.6)*Math.PI)*.5;
      if(doll.armL){doll.armL.rotation.z=-.38-Math.sin(k*Math.PI)*1.6;doll.armR.rotation.z=.38+Math.sin(k*Math.PI)*1.6;}
      if(t>1.6){dance=null;yaw=Math.round(yaw/(Math.PI*2))*Math.PI*2;}}
    else if(dance.kind==='bounce'){y=Math.abs(Math.sin(t*5))*.18;if(t>2)dance=null;}
  }else if(doll.armL){doll.armL.rotation.z=lerp(doll.armL.rotation.z,-.38,.15);doll.armR.rotation.z=lerp(doll.armR.rotation.z,.38,.15);}
  const cur=doll.spin.rotation.y;const ny=lerp(cur,yaw,.18);doll.spin.rotation.y=ny;
  doll.spin.position.y=y;
  const inertia={yaw:ny-lastYaw,y:y-lastY};lastYaw=ny;lastY=y;
  // 숨쉬기
  const tm=performance.now()/1000;doll.head.rotation.z=Math.sin(tm*1.3)*.025;doll.head.position.y=HY+Math.sin(tm*2.2)*.008;
  doll.update(dt,inertia);
  // 요정
  if(fairies.visible){const ch=fairies.userData.cheer>performance.now();fairies.children.forEach((f,i)=>{const u=f.userData;u.ph+=dt*(ch?9:2.4);
    f.position.y=u.base.y+(ch?Math.abs(Math.sin(u.ph))*.45:Math.sin(u.ph)*.12);f.rotation.z=ch?Math.sin(u.ph)*.2:0;u.wings.children.forEach((w,k)=>{w.rotation.y=(k%4<2?1:-1)*(.7+Math.sin(tm*14+i)*.35);});});}
  if(spots.children.length)spots.children.forEach((s,i)=>{s.rotation.z=Math.sin(tm*.8+i*2)*.35;});
  stepParticles(dt);
  renderer.render(scene,camera);
  // 느린 기기에서는 화질을 조금 낮춰요
  perf.n++;perf.t+=dt;if(perf.t>2.5){const fps=perf.n/perf.t;perf.n=0;perf.t=0;
    if(fps<32&&perf.level===0){perf.level=1;renderer.setPixelRatio(1);E.mount(host,true);}
    else if(fps<26&&perf.level===1){perf.level=2;renderer.shadowMap.enabled=false;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});}}
}
const perf={n:0,t:0,level:0};
E.renderNow=()=>{placeCam();renderer.render(scene,camera);return renderer.domElement;};

/* 손가락 위치로 인형 찾기 */
function setRay(e){const r=renderer.domElement.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*2-1,y=-(e.clientY-r.top)/r.height*2+1;ray.setFromCamera({x,y},camera);}
E.hit=(e,which)=>{
  if(!doll)return null;setRay(e);doll.group.updateMatrixWorld(true);
  const objs=[];doll.group.traverse(o=>{if(o.isMesh&&o.visible&&o.name&&(!which||which.includes(o.name)))objs.push(o);});
  const h=ray.intersectObjects(objs,false)[0];if(!h)return null;
  const local=doll.spin.worldToLocal(h.point.clone());
  const out={name:h.object.name,point:h.point,local,obj:h.object};
  if(h.object.name==='face'&&h.uv){out.fx=h.uv.x*2-1;out.fy=h.uv.y*2-1;}
  out.headLocal=doll.head.worldToLocal(h.point.clone());
  return out;
};
E.hitDeco=(e)=>{if(!doll)return null;setRay(e);const h=ray.intersectObjects(doll.decoG.children,true)[0];return h?h.object.userData.deco:null;};
E.toScreen=(v)=>{const p=v.clone().project(camera);const r=renderer.domElement.getBoundingClientRect();return {x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height};};
E.rayPoint=(e,dist)=>{setRay(e);return ray.ray.origin.clone().addScaledVector(ray.ray.direction,dist||camD*.85);};
E.spinLocalToWorld=(v)=>doll.spin.localToWorld(v.clone());

/* ========== 머리 손질 도구 ========== */
function strandsNear(localP,r){const H=doll.hair,P=H.pos,out=[];for(let i=0;i<H.strands.length;i++){const o=i*NPT;for(let k=0;k<NPT;k+=2){const j=(o+k)*3;const dx=P[j]-localP.x,dy=P[j+1]-localP.y,dz=P[j+2]-localP.z;if(dx*dx+dy*dy+dz*dz<r*r){out.push(i);break;}}}return out;}
E.grow=(localP)=>{const H=doll.hair;let n=0;for(const i of strandsNear(localP,.45)){const s=H.strands[i];const max=s.kind==='bang'?1.25:(s.kind==='tied'?(H.S.tail>0?3.2:0):3.6);if(s.len<max){s.len=Math.min(max,s.len+.035);H.computeTarget(i);n++;}}
  if(H.braid&&localP.distanceTo(H.braidP[H.braid.n-1])<.8){H.braid.len=Math.min(3,H.braid.len+.03);n++;}return n;};
E.curl=(localP,amt)=>{const H=doll.hair;let n=0;for(const i of strandsNear(localP,.45)){const s=H.strands[i];if(s.kind==='bang'&&amt>0)continue;const c=clamp(s.curl+amt,0,.24);if(c!==s.curl){s.curl=c;H.computeTarget(i);n++;}}return n;};
E.dye=(localP,color)=>{const H=doll.hair;let n=0;for(const i of strandsNear(localP,.4)){if(H.strands[i].dyed!==color){H.strands[i].dyed=color;n++;}}if(n)H.setColor(H.key);return n;};
E.wind=(localP,dir,on)=>{doll.hair.wind=on?{p:localP,d:dir,r:1.1,s:.03}:null;};
E.resetHair=()=>{const H=doll.hair;H.strands.forEach((s,i)=>{s.len=s.len0;s.curl=H.S.curl||0;s.dyed=null;H.computeTarget(i);});if(H.braid)H.braid.len=H.braid.len0;H.setColor(H.key);};
// 가위: 손가락이 지나간 화면 선분 가까운 마디에서 자르기
E.cut=(a,b)=>{
  const H=doll.hair,P=H.pos;doll.group.updateMatrixWorld(true);const m=doll.spin.matrixWorld,r=renderer.domElement.getBoundingClientRect();
  const v=new V3();let cutN=0;const cutPts=[];
  const segD=(px,py)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1;const t=clamp(((px-a.x)*dx+(py-a.y)*dy)/L,0,1);return Math.hypot(px-(a.x+dx*t),py-(a.y+dy*t));};
  for(let i=0;i<H.strands.length;i++){const s=H.strands[i],o=i*NPT;
    let first=s.kind==='bang'?3:s.kind==='tied'?(H.S.tail>0?7:99):3;if(first>NSEG)continue;
    for(let k=first;k<NPT;k++){const j=(o+k)*3;v.set(P[j],P[j+1],P[j+2]).applyMatrix4(m).project(camera);
      const sx=r.left+(v.x+1)/2*r.width,sy=r.top+(1-v.y)/2*r.height;
      if(segD(sx,sy)<16){const ratio=s.kind==='tied'?(k-6)/(NSEG-6):k/NSEG;const nl=Math.max(s.kind==='bang'?.18:.35,s.len*ratio);
        if(nl<s.len-.05){for(let q=k;q<NPT;q+=3)cutPts.push(new V3(P[(o+q)*3],P[(o+q)*3+1],P[(o+q)*3+2]));s.len=nl;H.computeTarget(i);cutN++;}break;}}}
  if(H.braid){for(let k=3;k<H.braid.n;k++){v.copy(H.braidP[k]).applyMatrix4(m).project(camera);const sx=r.left+(v.x+1)/2*r.width,sy=r.top+(1-v.y)/2*r.height;
    if(segD(sx,sy)<24){const nl=Math.max(.6,H.braid.len*k/H.braid.n);if(nl<H.braid.len-.05){cutPts.push(H.braidP[k].clone());H.braid.len=nl;cutN++;}break;}}}
  cutPts.forEach(p=>spawnClip(p,H));return cutN;
};

/* ========== 반짝이·물방울·바람·잘린 머리카락 ========== */
function initParticles(){
  for(const k of ['spark','drop','wind']){const max=500;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(max*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(max*3),3));
    const m=new THREE.PointsMaterial({size:k==='spark'?.22:k==='drop'?.09:.14,map:dotTex(k==='spark'?'spark':'dot'),vertexColors:true,transparent:true,depthWrite:false,blending:k==='spark'?THREE.AdditiveBlending:THREE.NormalBlending,opacity:k==='wind'?.6:.9});
    const pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);partsMesh[k]={pts,max,list:[]};}
  clipMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.03,.22,.015),new THREE.MeshStandardMaterial({color:'#fff',roughness:.5}),160);clipMesh.count=0;clipMesh.frustumCulled=false;scene.add(clipMesh);
}
const SPARK_C=['#ffffff','#fff6a0','#ffc4e1','#c9e8ff'];
E.spark=(worldP,n=12,spread=.4,cols)=>{const L=partsMesh.spark.list;for(let i=0;i<n;i++)L.push({p:worldP.clone().add(new V3(rand(-spread,spread),rand(-spread,spread),rand(-spread,spread)*.5)),v:new V3(rand(-.3,.3),rand(.2,1.2),rand(-.2,.2)),life:rand(.5,.95),max:.95,c:new THREE.Color((cols||SPARK_C)[Math.random()*(cols||SPARK_C).length|0])});};
E.drops=(worldP,n=4)=>{const L=partsMesh.drop.list;for(let i=0;i<n;i++)L.push({p:worldP.clone().add(new V3(rand(-.15,.15),rand(0,.2),rand(-.1,.1))),v:new V3(rand(-.3,.3),rand(-1.5,-.5),rand(-.1,.3)),g:-9,life:.7,max:.7,c:new THREE.Color('#7cc8ff')});};
E.windFx=(worldP,dir)=>{const L=partsMesh.wind.list;L.push({p:worldP.clone().add(new V3(rand(-.1,.1),rand(-.1,.1),0)),v:dir.clone().multiplyScalar(rand(2,3.5)).add(new V3(rand(-.3,.3),rand(-.3,.3),0)),life:.35,max:.35,c:new THREE.Color('#ffffff')});};
function spawnClip(localP,H){const w=doll.spin.localToWorld(localP.clone());clip.push({p:w,v:new V3(rand(-.4,.4),rand(0,.6),rand(.1,.6)),r:new THREE.Euler(rand(0,6),rand(0,6),rand(0,6)),vr:rand(-6,6),life:1.6,c:new THREE.Color(H.key==='rainbow'?'#e29ac4':(HAIR_HEX[H.key]||H.key))});if(clip.length>150)clip.shift();}
function stepParticles(dt){
  for(const k in partsMesh){const P=partsMesh[k];P.list=P.list.filter(p=>(p.life-=dt)>0);if(P.list.length>P.max)P.list.splice(0,P.list.length-P.max);
    const pa=P.pts.geometry.attributes.position.array,ca=P.pts.geometry.attributes.color.array;let i=0;
    for(const p of P.list){if(p.g)p.v.y+=p.g*dt;p.p.addScaledVector(p.v,dt);const a=p.life/p.max;pa[i*3]=p.p.x;pa[i*3+1]=p.p.y;pa[i*3+2]=p.p.z;ca[i*3]=p.c.r*a;ca[i*3+1]=p.c.g*a;ca[i*3+2]=p.c.b*a;i++;}
    P.pts.geometry.setDrawRange(0,i);P.pts.geometry.attributes.position.needsUpdate=true;P.pts.geometry.attributes.color.needsUpdate=true;}
  clip=clip.filter(c=>(c.life-=dt)>0);const m=new THREE.Matrix4(),q=new THREE.Quaternion();let n=0;
  for(const c of clip){c.v.y-=4*dt;c.p.addScaledVector(c.v,dt);if(c.p.y<.02){c.p.y=.02;c.v.set(0,0,0);c.vr=0;}c.r.x+=c.vr*dt;q.setFromEuler(c.r);m.compose(c.p,q,new V3(1,1,1));clipMesh.setMatrixAt(n,m);clipMesh.setColorAt(n,c.c);n++;}
  clipMesh.count=n;clipMesh.instanceMatrix.needsUpdate=true;if(clipMesh.instanceColor)clipMesh.instanceColor.needsUpdate=true;
}
E.clearFx=()=>{for(const k in partsMesh)partsMesh[k].list=[];clip=[];};

/* ========== 작은 그림 (손님 카드, 머리 모양 보기) ========== */
let tR=null,tScene=null,tCam=null;const thumbCache=new Map();
function thumbSetup(){
  if(tR)return;tR=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});tR.setPixelRatio(1);tR.toneMapping=THREE.NeutralToneMapping;tR.toneMappingExposure=1.05;
  tScene=new THREE.Scene();tScene.environment=scene.environment;tScene.environmentIntensity=.75;
  tScene.add(new THREE.HemisphereLight('#fff6fb','#ffc8dc',.9));const k=new THREE.DirectionalLight('#fff4ec',2.2);k.position.set(-3,6,5);tScene.add(k);
  const f=new THREE.DirectionalLight('#e8e4ff',.7);f.position.set(4,3,3);tScene.add(f);const r=new THREE.DirectionalLight('#ffd6f0',1.2);r.position.set(0,4,-5);tScene.add(r);
  tCam=new THREE.PerspectiveCamera(30,1,.1,100);
}
function thumbRender(obj,w,h,t,d,tilt=.08,yawA=0){
  thumbSetup();tR.setSize(w,h,false);tCam.aspect=w/h;tCam.updateProjectionMatrix();
  const c=new V3(...t);tCam.position.set(Math.sin(yawA)*Math.cos(tilt)*d,c.y+Math.sin(tilt)*d,Math.cos(yawA)*Math.cos(tilt)*d);tCam.lookAt(c);
  tScene.add(obj);tR.render(tScene,tCam);tScene.remove(obj);return tR.domElement.toDataURL('image/png');
}
E.thumbDoll=(st,w,h,viewK='card',yawA=0)=>{const v=VIEWS[viewK];const d=new Doll(st,{lite:true});const url=thumbRender(d.group,w,h,v.t,v.d,v.tilt,yawA);d.dispose();return url;};
E.thumbCached=(key,fn)=>{if(thumbCache.has(key))return thumbCache.get(key);const u=fn();thumbCache.set(key,u);if(thumbCache.size>160)thumbCache.delete(thumbCache.keys().next().value);return u;};
E.thumbObj=(kind,k,w=160,h=160)=>{const o=kind==='neck'?makeNecklace(k):makeWand(k);if(!o)return '';const g=new THREE.Group();g.add(o);
  if(kind==='neck'){o.rotation.x=.5;return thumbRender(g,w,h,[0,-.05,0],1.6,.15);}o.rotation.z=-.3;return thumbRender(g,w,h,[0,.38,0],2.4,.1);};

/* ========== 사진 ========== */
E.photo=(w,h)=>{
  const oldW=renderer.domElement.width,oldH=renderer.domElement.height,pr=renderer.getPixelRatio();
  renderer.setPixelRatio(1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();placeCam();
  renderer.render(scene,camera);const c=mkCanvas(w,h);c.getContext('2d').drawImage(renderer.domElement,0,0);
  renderer.setPixelRatio(pr);E.mount(host,true);return c;
};
