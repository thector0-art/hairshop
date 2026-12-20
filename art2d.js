// 2D 그림 도구: 아이템 아이콘, 요정 친구 아이콘, 사진 배경 (모두 이 게임을 위해 새로 그린 그림)
export const NS='http://www.w3.org/2000/svg';
export const pick=a=>a[Math.random()*a.length|0];
let uid=0;export const nid=()=>'u'+(uid++);
function shade(hex,amt){
  const c=hex.replace('#','');let r=parseInt(c.substr(0,2),16),g=parseInt(c.substr(2,2),16),b=parseInt(c.substr(4,2),16);
  if(amt<0){r*=1+amt;g*=1+amt;b*=1+amt}else{r+=(255-r)*amt;g+=(255-g)*amt;b+=(255-b)*amt}
  return '#'+[r,g,b].map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
}
function rgba(hex,a){const c=hex.replace('#','');return `rgba(${parseInt(c.substr(0,2),16)},${parseInt(c.substr(2,2),16)},${parseInt(c.substr(4,2),16)},${a})`;}
function mirror(d,W=400){return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g,(m,x,y)=>(+(W-x).toFixed(1))+','+y);}
function heartD(cx,cy,r){return `M${cx},${cy+r} C${cx-r*1.7},${cy-r*.15} ${cx-r*.95},${cy-r*1.45} ${cx},${cy-r*.55} C${cx+r*.95},${cy-r*1.45} ${cx+r*1.7},${cy-r*.15} ${cx},${cy+r} Z`;}
function starD(cx,cy,R,r){let d='';for(let i=0;i<10;i++){const a=(-90+i*36)*Math.PI/180,q=i%2?r:R;d+=(i?'L':'M')+(cx+Math.cos(a)*q).toFixed(1)+','+(cy+Math.sin(a)*q).toFixed(1)+' ';}return d+'Z';}
function snowD(cx,cy,r){let d='';for(let i=0;i<6;i++){const a=i*Math.PI/3,ex=cx+Math.cos(a)*r,ey=cy+Math.sin(a)*r;d+=`M${cx},${cy} L${ex.toFixed(1)},${ey.toFixed(1)} `;
  const bx=cx+Math.cos(a)*r*.6,by=cy+Math.sin(a)*r*.6;for(const s of [-1,1]){const b=a+s*.7;d+=`M${bx.toFixed(1)},${by.toFixed(1)} L${(bx+Math.cos(b)*r*.33).toFixed(1)},${(by+Math.sin(b)*r*.33).toFixed(1)} `;}}return d;}
function twinkleD(cx,cy,s){return `M${cx},${cy-s} Q${cx},${cy} ${cx+s},${cy} Q${cx},${cy} ${cx},${cy+s} Q${cx},${cy} ${cx-s},${cy} Q${cx},${cy} ${cx},${cy-s}Z`;}
function scal(xr,xl,y,n,dep){let s='';const w=(xr-xl)/n;for(let i=0;i<n;i++){const a=xr-w*i,b=a-w;s+=` Q${(a-w/2).toFixed(1)},${y+dep} ${b.toFixed(1)},${y}`;}return s;}
const petals=[0,72,144,216,288].map(a=>`<circle cx="${(Math.cos(a*Math.PI/180)*11).toFixed(1)}" cy="${(Math.sin(a*Math.PI/180)*11).toFixed(1)}" r="10" fill="#ffb8d8" stroke="#ff7fb6" stroke-width="1.5"/>`).join('');
const ITEM={
 bow:{n:'리본',svg:`<path d="M0,0 C-10,-18 -34,-22 -33,-3 C-32,15 -12,12 0,0Z" fill="#ff5fa2" stroke="#d63f84" stroke-width="2"/><path d="M0,0 C10,-18 34,-22 33,-3 C32,15 12,12 0,0Z" fill="#ff5fa2" stroke="#d63f84" stroke-width="2"/><path d="M-4,4 L-14,26 L-6,23 L-2,28Z M4,4 L14,26 L6,23 L2,28Z" fill="#ff5fa2" stroke="#d63f84" stroke-width="1.5"/><circle r="7" fill="#ff7fb6" stroke="#d63f84" stroke-width="2"/><path d="M-25,-8 Q-19,-14 -11,-9" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7"/>`},
 flower:{n:'꽃핀',svg:petals+`<circle r="7" fill="#ffe066" stroke="#f0b400" stroke-width="1.5"/>`},
 heart:{n:'하트핀',svg:`<path d="${heartD(0,0,17)}" fill="#ff4f8b" stroke="#d6336c" stroke-width="2"/><ellipse cx="-8" cy="-8" rx="4.5" ry="2.6" fill="#fff" opacity=".75" transform="rotate(-35 -8 -8)"/>`},
 star:{n:'별핀',svg:`<path d="${starD(0,0,21,9)}" fill="#ffe066" stroke="#e8a800" stroke-width="2" stroke-linejoin="round"/><circle cx="-5" cy="-5" r="2.5" fill="#fff" opacity=".8"/>`},
 butterfly:{n:'나비핀',svg:`<ellipse cx="-13" cy="-8" rx="14" ry="11" transform="rotate(-25 -13 -8)" fill="#c9a8ff" stroke="#9b6bff" stroke-width="2"/><ellipse cx="13" cy="-8" rx="14" ry="11" transform="rotate(25 13 -8)" fill="#c9a8ff" stroke="#9b6bff" stroke-width="2"/><ellipse cx="-10" cy="9" rx="9" ry="7" transform="rotate(25 -10 9)" fill="#ffb8e0" stroke="#e07ab8" stroke-width="2"/><ellipse cx="10" cy="9" rx="9" ry="7" transform="rotate(-25 10 9)" fill="#ffb8e0" stroke="#e07ab8" stroke-width="2"/><ellipse rx="3.2" ry="14" fill="#6a3fb8"/><path d="M-1,-13 Q-5,-22 -9,-24 M1,-13 Q5,-22 9,-24" stroke="#6a3fb8" stroke-width="1.8" fill="none"/><circle cx="-14" cy="-9" r="3" fill="#fff" opacity=".8"/><circle cx="14" cy="-9" r="3" fill="#fff" opacity=".8"/>`},
 crown:{n:'왕관',svg:`<path d="M-34,16 L-38,-16 L-19,0 L0,-28 L19,0 L38,-16 L34,16Z" fill="#ffd54a" stroke="#d9a400" stroke-width="2.5" stroke-linejoin="round"/><rect x="-34" y="10" width="68" height="9" rx="3" fill="#ffc21a" stroke="#d9a400" stroke-width="1.5"/><circle cx="0" cy="2" r="6" fill="#ff4f8b"/><circle cx="-20" cy="7" r="4" fill="#5ec8ff"/><circle cx="20" cy="7" r="4" fill="#7ee0a0"/><circle cx="0" cy="-28" r="4.5" fill="#fff6a0" stroke="#d9a400"/><circle cx="-38" cy="-16" r="4" fill="#fff6a0" stroke="#d9a400"/><circle cx="38" cy="-16" r="4" fill="#fff6a0" stroke="#d9a400"/>`},
 tiara:{n:'티아라',svg:`<path d="M-46,14 Q0,-6 46,14 L42,20 Q0,4 -42,20Z" fill="#eef1ff" stroke="#9aa6d8" stroke-width="2"/><path d="M-36,10 L-27,-9 L-18,4 L-10,2 L0,-26 L10,2 L18,4 L27,-9 L36,10 Q0,-3 -36,10Z" fill="#e3e8ff" stroke="#9aa6d8" stroke-width="2" stroke-linejoin="round"/><path d="${heartD(0,-6,6)}" fill="#ff6fae"/><circle cx="-26" cy="-3" r="3.5" fill="#8fd6ff"/><circle cx="26" cy="-3" r="3.5" fill="#8fd6ff"/>`},
 gem:{n:'보석',svg:`<path d="M0,-17 L15,-4 L0,19 L-15,-4Z" fill="#7fd8ff" stroke="#3aa8e0" stroke-width="2" stroke-linejoin="round"/><path d="M-15,-4 L15,-4 M0,-17 L-6,-4 L0,19 L6,-4Z" stroke="#fff" stroke-width="1.3" fill="none" opacity=".8"/>`},
 moon:{n:'달',svg:`<path d="M4,-18 A18,18 0 1,0 12,14 A14,14 0 1,1 4,-18Z" fill="#ffe066" stroke="#e0a800" stroke-width="2"/>`},
 snowflake:{n:'눈꽃핀',svg:`<path d="${snowD(0,0,21)}" stroke="#5fb0ea" stroke-width="5.5" fill="none" stroke-linecap="round"/><path d="${snowD(0,0,21)}" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle r="4.5" fill="#bfe6ff" stroke="#5fb0ea" stroke-width="1.5"/>`},
 note:{n:'음표',svg:`<ellipse cx="-7" cy="12" rx="10" ry="7" transform="rotate(-20 -7 12)" fill="#9b6bff" stroke="#6a3fb8" stroke-width="1.5"/><path d="M2,10 L2,-20 Q16,-14 14,0" stroke="#9b6bff" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="-10" cy="9" r="2.5" fill="#fff" opacity=".7"/>`}
};

/* 요정 친구들 (이 게임을 위해 새로 만든 캐릭터) */
const FAIRY={
 lulu:{n:'루루',c1:'#ffc4e1',c2:'#ff6fae',top:'heart',em:'heart'},
 byeoli:{n:'별이',c1:'#fff1a6',c2:'#f0b000',top:'star',em:'star'},
 dali:{n:'달이',c1:'#cfe8ff',c2:'#5fa8f5',top:'ears',em:'moon'},
 bangul:{n:'방울이',c1:'#c9f5e7',c2:'#2fc29a',top:'bubble',em:'drop'},
 ribbon:{n:'리본이',c1:'#e8d9ff',c2:'#9b6bff',top:'bow',em:'heart'},
 bomi:{n:'봄이',c1:'#ffdcc8',c2:'#ff8a5c',top:'flower',em:'twinkle'},
 snow:{n:'눈송이',c1:'#ffffff',c2:'#78c0ee',top:'snow',em:'snow'}
};
function fairySVG(key){
  const f=FAIRY[key],c1=f.c1,c2=f.c2,P=nid();
  const em={heart:`<path d="${heartD(0,-19,6)}" fill="#ff4f8b"/>`,star:`<path d="${starD(0,-20,8,3.5)}" fill="#ffb000"/>`,
    moon:`<path d="M3,-29 A9,9 0 1,0 3,-11 A7,7 0 1,1 3,-29Z" fill="#ffc400"/>`,drop:`<path d="M0,-30 Q9,-17 0,-11 Q-9,-17 0,-30Z" fill="#4fc0ff"/>`,
    twinkle:`<path d="${twinkleD(0,-20,9)}" fill="#ffb000"/>`,snow:`<path d="${snowD(0,-20,8)}" stroke="#5fb0ea" stroke-width="2.2" fill="none" stroke-linecap="round"/>`}[f.em];
  let top='';
  switch(f.top){
   case 'heart':top=`<path d="M-14,-34 Q-22,-50 -27,-58 M14,-34 Q22,-50 27,-58" stroke="${c2}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="${heartD(-27,-61,7)}" fill="${c2}"/><path d="${heartD(27,-61,7)}" fill="${c2}"/>`;break;
   case 'star':top=`<path d="M-12,-35 Q-18,-50 -22,-58 M12,-35 Q18,-50 22,-58" stroke="${c2}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="${starD(-22,-61,10,4.5)}" fill="#ffd000" stroke="${c2}" stroke-width="1.5"/><path d="${starD(22,-61,10,4.5)}" fill="#ffd000" stroke="${c2}" stroke-width="1.5"/>`;break;
   case 'ears':top=`<ellipse cx="-17" cy="-50" rx="10" ry="23" transform="rotate(-14 -17 -50)" fill="${c1}" stroke="${c2}" stroke-width="3"/><ellipse cx="17" cy="-50" rx="10" ry="23" transform="rotate(14 17 -50)" fill="${c1}" stroke="${c2}" stroke-width="3"/><ellipse cx="-17" cy="-49" rx="5" ry="15" transform="rotate(-14 -17 -49)" fill="#ffc1d9"/><ellipse cx="17" cy="-49" rx="5" ry="15" transform="rotate(14 17 -49)" fill="#ffc1d9"/>`;break;
   case 'bubble':top=[[-18,-46,11],[6,-57,14],[25,-42,8]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#e6fbff" fill-opacity=".8" stroke="${c2}" stroke-width="2"/><circle cx="${x-r*.35}" cy="${y-r*.35}" r="${r*.25}" fill="#fff"/>`).join('');break;
   case 'bow':top=`<g transform="translate(0,-44) scale(.9)">${ITEM.bow.svg.replace(/#ff5fa2/g,'#b48cff').replace(/#d63f84/g,'#7a4fd8').replace(/#ff7fb6/g,'#c9a8ff')}</g>`;break;
   case 'flower':top=`<path d="M-10,-38 Q-15,-52 -9,-60" stroke="${c2}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="-9" cy="-62" r="4.5" fill="${c2}"/><g transform="translate(20,-38) scale(.95)">${petals}<circle r="7" fill="#ffe066" stroke="#f0b400" stroke-width="1.5"/></g>`;break;
   case 'snow':top=`<path d="${snowD(0,-50,17)}" stroke="${c2}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="${snowD(0,-50,17)}" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;break;
  }
  const eye=x=>`<ellipse cx="${x}" cy="3" rx="9" ry="12" fill="#3a2440"/><ellipse cx="${x}" cy="9" rx="6.5" ry="5" fill="${c2}" opacity=".85"/><circle cx="${x-3}" cy="-2.5" r="3.8" fill="#fff"/><circle cx="${x+3.2}" cy="9" r="1.8" fill="#fff"/>`;
  return `<svg viewBox="-80 -86 160 160" width="100%" height="100%"><defs><radialGradient id="${P}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${shade(c1,.3)}"/><stop offset=".85" stop-color="${c1}"/><stop offset="1" stop-color="${shade(c1,-.14)}"/></radialGradient></defs>
  <ellipse cx="0" cy="66" rx="32" ry="5" fill="#6a2450" opacity=".13"/>
  <ellipse cx="-44" cy="-8" rx="27" ry="16" transform="rotate(-28 -44 -8)" fill="#fff" fill-opacity=".92" stroke="${c2}" stroke-width="2.5"/><ellipse cx="44" cy="-8" rx="27" ry="16" transform="rotate(28 44 -8)" fill="#fff" fill-opacity=".92" stroke="${c2}" stroke-width="2.5"/>
  <ellipse cx="-36" cy="12" rx="13" ry="8" transform="rotate(-18 -36 12)" fill="#fff" fill-opacity=".85" stroke="${c2}" stroke-width="2"/><ellipse cx="36" cy="12" rx="13" ry="8" transform="rotate(18 36 12)" fill="#fff" fill-opacity=".85" stroke="${c2}" stroke-width="2"/>
  ${top}
  <ellipse cx="-15" cy="42" rx="11" ry="7" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><ellipse cx="15" cy="42" rx="11" ry="7" fill="${c1}" stroke="${c2}" stroke-width="2.5"/>
  <ellipse cx="0" cy="2" rx="45" ry="41" fill="url(#${P})" stroke="${c2}" stroke-width="3"/>
  <ellipse cx="0" cy="25" rx="22" ry="12" fill="#fff" opacity=".45"/>
  <ellipse cx="-41" cy="18" rx="7" ry="10" transform="rotate(30 -41 18)" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><ellipse cx="41" cy="18" rx="7" ry="10" transform="rotate(-30 41 18)" fill="${c1}" stroke="${c2}" stroke-width="2.5"/>
  ${em}${eye(-16)}${eye(16)}
  <ellipse cx="-29" cy="15" rx="7.5" ry="4.5" fill="#ff8fb0" opacity=".75"/><ellipse cx="29" cy="15" rx="7.5" ry="4.5" fill="#ff8fb0" opacity=".75"/>
  <path d="M-7,15 Q-3.5,20 0,15.5 Q3.5,20 7,15" stroke="#3a2440" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}
const LULU=()=>fairySVG('lulu');

/* ========== 배경 그림 ========== */
function sceneSVG(id,sized){
  const P=nid();let o='';let seed=7;const r=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};
  const sz=sized?' width="1280" height="720"':'';
  if(id==='ball'){
    o+=`<defs><linearGradient id="${P}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a98cf5"/><stop offset="1" stop-color="#ffc8e6"/></linearGradient><radialGradient id="${P}s" cx=".5" cy=".2" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="1280" height="720" fill="url(#${P}w)"/>`;
    for(const x of [300,500,780,980])o+=`<path d="M${x-62},470 L${x-62},250 Q${x-62},160 ${x},160 Q${x+62},160 ${x+62},250 L${x+62},470Z" fill="#e3ebff" fill-opacity=".55" stroke="#fff" stroke-width="7"/><path d="M${x},164 L${x},470 M${x-62},320 L${x+62},320" stroke="#fff" stroke-width="4" opacity=".8"/>`;
    o+=`<rect y="500" width="1280" height="220" fill="#ffd3ea"/>`;
    for(let x=-640;x<=1920;x+=160)o+=`<path d="M${640+(x-640)*.3},500 L${x},720" stroke="#f3a9cf" stroke-width="3"/>`;
    for(const y of [530,575,640])o+=`<path d="M0,${y} L1280,${y}" stroke="#f3a9cf" stroke-width="3"/>`;
    o+=`<path d="M560,0 L720,0 L980,660 L300,660Z" fill="url(#${P}s)"/><ellipse cx="640" cy="640" rx="330" ry="60" fill="#fff" opacity=".45"/>`;
    o+=`<line x1="640" y1="0" x2="640" y2="60" stroke="#e0b030" stroke-width="5"/><path d="M566,70 Q640,134 714,70 Z" fill="#ffd54a" stroke="#d9a400" stroke-width="3"/>`+[580,610,640,670,700].map(x=>`<rect x="${x-4}" y="48" width="8" height="22" fill="#fffaf0"/><ellipse cx="${x}" cy="42" rx="4" ry="7" fill="#ffb000"/>`).join('')+[592,616,640,664,688].map((x,i)=>`<circle cx="${x}" cy="${98+(i%2)*14}" r="5.5" fill="#e8f6ff" stroke="#fff" stroke-width="2"/>`).join('');
    const cl='M0,0 L240,0 Q180,210 210,430 Q140,580 70,720 L0,720Z',fl='M60,0 Q40,300 30,720 M130,0 Q110,300 60,720 M190,0 Q150,250 150,500';
    o+=`<path d="${cl}" fill="#ff6fae"/><path d="${fl}" stroke="#e0528f" stroke-width="5" fill="none"/><path d="${mirror(cl,1280)}" fill="#ff6fae"/><path d="${mirror(fl,1280)}" stroke="#e0528f" stroke-width="5" fill="none"/>`;
    o+=`<path d="M0,0 L1280,0 L1280,44${scal(1280,0,44,10,44)} Z" fill="#ff8cc0" stroke="#ffd54a" stroke-width="5"/>`;
    for(let i=0;i<14;i++)o+=`<path d="${starD(r()*1280,140+r()*330,4+r()*7,1.6+r()*2)}" fill="#fff" opacity="${.5+r()*.5}"/>`;
  }else if(id==='garden'){
    o+=`<defs><linearGradient id="${P}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdcff"/><stop offset="1" stop-color="#eafaff"/></linearGradient></defs><rect width="1280" height="720" fill="url(#${P}w)"/>`;
    ['#ff8fa3','#ffc27a','#fff08a','#a6f0c6','#9ad8ff','#c9a8ff'].forEach((c,i)=>{o+=`<path d="M200,520 A440,400 0 0,1 1080,520" stroke="${c}" stroke-width="22" fill="none" transform="translate(0,${i*22})" opacity=".85"/>`;});
    o+=`<circle cx="1140" cy="110" r="60" fill="#fff07a"/>`;
    for(const [x,y,s] of [[180,120,1],[520,80,.8],[900,150,1.1]])o+=`<g transform="translate(${x},${y}) scale(${s})" fill="#fff"><circle r="34"/><circle cx="36" cy="8" r="28"/><circle cx="-36" cy="10" r="26"/><circle cx="10" cy="20" r="30"/></g>`;
    o+=`<path d="M0,520 Q320,440 640,520 Q960,600 1280,500 L1280,720 L0,720Z" fill="#9be39b"/><path d="M0,600 Q400,540 760,610 Q1040,660 1280,600 L1280,720 L0,720Z" fill="#7fd47f"/>`;
    for(let i=0;i<40;i++){const x=r()*1280,y=560+r()*150,c=pick(['#ff8fc0','#fff07a','#c9a8ff','#ff9a76','#ffffff']),s=.6+r()*.7;o+=`<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})">${[0,72,144,216,288].map(a=>`<circle cx="${(Math.cos(a*Math.PI/180)*8).toFixed(1)}" cy="${(Math.sin(a*Math.PI/180)*8).toFixed(1)}" r="7" fill="${c}"/>`).join('')}<circle r="5" fill="#ffb000"/></g>`;}
    o+=`<g transform="translate(300,330) scale(1.3)">${ITEM.butterfly.svg}</g><g transform="translate(980,300) scale(1.1) rotate(15)">${ITEM.butterfly.svg}</g>`;
  }else if(id==='night'){
    o+=`<defs><linearGradient id="${P}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25246a"/><stop offset="1" stop-color="#8a64d6"/></linearGradient></defs><rect width="1280" height="720" fill="url(#${P}w)"/>`;
    for(let i=0;i<70;i++)o+=`<path d="${starD(r()*1280,r()*460,2+r()*6,1+r()*2)}" fill="${pick(['#fff','#fff6a0','#ffd1f0'])}" opacity="${.5+r()*.5}"/>`;
    o+=`<path d="M1080,60 A70,70 0 1,0 1150,190 A56,56 0 1,1 1080,60Z" fill="#fff3a6"/>`;
    o+=`<g fill="#d9b8ff" opacity=".9"><rect x="470" y="330" width="340" height="260"/><rect x="430" y="260" width="70" height="330"/><rect x="780" y="260" width="70" height="330"/><rect x="595" y="220" width="90" height="370"/><path d="M420,262 L465,170 L510,262Z M770,262 L815,170 L860,262Z M585,222 L640,110 L695,222Z"/></g>`;
    o+=`<g fill="#fff6a0">${[[455,320],[815,320],[625,280],[540,420],[720,420]].map(([x,y])=>`<path d="M${x},${y+30} L${x},${y+8} Q${x+12},${y-8} ${x+24},${y+8} L${x+24},${y+30}Z"/>`).join('')}</g><path d="M600,590 L600,520 Q640,480 680,520 L680,590Z" fill="#b48ae8"/>`;
    o+=`<path d="M0,600 Q320,540 640,590 Q960,640 1280,560 L1280,720 L0,720Z" fill="#5a3fa0"/>`;
  }else if(id==='concert'){
    const cols=['#ff5fd2','#7a5cff','#5fd8ff','#3a2a7a','#3a2a7a','#3a2a7a','#3a2a7a'],glow=['#ff5fd2','#5fd8ff','#ffd54a','#b48cff','#7dffb0'];
    o+=`<defs><linearGradient id="${P}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160c38"/><stop offset="1" stop-color="#4a1f7a"/></linearGradient></defs><rect width="1280" height="720" fill="url(#${P}w)"/>`;
    for(let y=40;y<480;y+=36)for(let x=30;x<1270;x+=36)o+=`<circle cx="${x}" cy="${y}" r="5" fill="${cols[(r()*cols.length)|0]}" opacity=".5"/>`;
    o+=`<path d="${starD(640,210,150,62)}" fill="none" stroke="#ff5fd2" stroke-width="16" opacity=".35"/><path d="${starD(640,210,150,62)}" fill="none" stroke="#ffd54a" stroke-width="8"/><path d="${starD(640,210,150,62)}" fill="none" stroke="#fff" stroke-width="2.5"/>`;
    [[140,'#ff5fd2'],[640,'#5fd8ff'],[1140,'#ffd54a']].forEach(([x,c])=>{const bx=640+(x-640)*.45;o+=`<path d="M${x-22},0 L${x+22},0 L${bx+200},640 L${bx-200},640Z" fill="${c}" opacity=".17"/>`;});
    o+=`<rect y="500" width="1280" height="220" fill="#24104a"/><path d="M0,500 L1280,500" stroke="#ff5fd2" stroke-width="8"/><path d="M0,514 L1280,514" stroke="#5fd8ff" stroke-width="3" opacity=".8"/><ellipse cx="640" cy="640" rx="330" ry="58" fill="#fff" opacity=".16"/>`;
    for(let i=0;i<27;i++){const x=10+i*48+r()*10,y=706+r()*14,c=glow[(r()*glow.length)|0];o+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="26" fill="#110828"/><line x1="${(x+14).toFixed(0)}" y1="${(y-10).toFixed(0)}" x2="${(x+24).toFixed(0)}" y2="${(y-58).toFixed(0)}" stroke="#ddd" stroke-width="4"/><circle cx="${(x+25).toFixed(0)}" cy="${(y-64).toFixed(0)}" r="15" fill="${c}" opacity=".3"/><circle cx="${(x+25).toFixed(0)}" cy="${(y-64).toFixed(0)}" r="8" fill="${c}"/>`;}
    for(let i=0;i<18;i++)o+=`<path d="${twinkleD(r()*1280,r()*480,5+r()*8)}" fill="#fff" opacity="${.5+r()*.5}"/>`;
  }else{
    o+=`<defs><linearGradient id="${P}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd1e8"/><stop offset="1" stop-color="#ffeef7"/></linearGradient></defs><rect width="1280" height="720" fill="url(#${P}w)"/>`;
    for(let i=0;i<26;i++){const x=r()*1280,y=r()*720,s=20+r()*60;o+=`<path d="${heartD(x,y,s)}" fill="${pick(['#ff9ccf','#ffb8dc','#ff7fb6','#ffc4e1'])}" opacity="${.35+r()*.4}"/>`;}
    for(let i=0;i<20;i++)o+=`<path d="${starD(r()*1280,r()*720,5+r()*8,2+r()*2)}" fill="#fff"/>`;
    o+=`<path d="M0,40 Q160,110 320,40 Q480,110 640,40 Q800,110 960,40 Q1120,110 1280,40" stroke="#ff5fa2" stroke-width="6" fill="none"/>`+[160,480,800,1120].map(x=>`<g transform="translate(${x},76)">${ITEM.bow.svg}</g>`).join('');
  }
  return `<svg xmlns="${NS}" viewBox="0 0 1280 720"${sz} preserveAspectRatio="xMidYMid slice">${o}</svg>`;
}
const SCENES=[{id:'ball',n:'무도회장'},{id:'concert',n:'콘서트'},{id:'garden',n:'꽃밭'},{id:'night',n:'별밤 성'},{id:'hearts',n:'하트 나라'}];

export {shade,rgba,mirror,heartD,starD,snowD,twinkleD,scal,petals,ITEM,FAIRY,fairySVG,LULU,sceneSVG,SCENES};
