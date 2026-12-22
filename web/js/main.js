import * as T from '../vendor/three.module.min.js';
import {clamp,lerp,damp,wrapPi,smooth,merge,rbox,ball,cyl,cone,tor} from './util.js';
import {TRACKS,Track,WALL} from './track.js';
import {buildWorld,THEMES} from './world.js';
import {RACERS,makeKart} from './models.js';
import {Particles,Skids,Post} from './fx.js';
import {Game,ITEMS} from './game.js';
import {Net} from './net.js';
import {Sound} from './audio.js';
const $=i=>document.getElementById(i),store={get(k,d){try{return localStorage.getItem('pw.'+k)??d}catch{return d}},set(k,v){try{localStorage.setItem('pw.'+k,v)}catch{}}};
const NAMES=['1st','2nd','3rd','4th','5th','6th','7th','8th'],fmt=t=>`${t/60|0}:${(t%60).toFixed(2).padStart(5,'0')}`;
const net=new Net(),snd=new Sound(),me=net.id;
let racer=clamp(+store.get('racer',0)|0,0,7),ti=clamp(+store.get('track',0)|0,0,2),phase='menu',game=null,race=null,world,track,views=[],preview,paused=false,clock=0;const seen=new Set();

/* ---------- renderer ---------- */
const R=new T.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.25,3200),post=new Post(R),fx=new Particles(scene),skids=new Skids(scene);
let pr=Math.min(devicePixelRatio||1,2);
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);post.size(Math.round(w*pr),Math.round(h*pr));cam.aspect=w/h;fx.m.uniforms.h.value=h*pr;cam.updateProjectionMatrix();mapSize()}
addEventListener('resize',size);
/* keep it smooth: step the resolution down on phones that struggle */
let slow=0,fast=0;function adapt(dt){if(dt>1/48)slow+=dt;else slow=Math.max(0,slow-dt*2);if(slow>2.5&&!document.hidden){slow=0;if(pr>1.3){pr=Math.max(1.25,pr-.35);size()}else if(!post.lite){post.lite=true}else if(pr>.9){pr-=.2;size()}}}

/* ---------- course ---------- */
function loadTrack(i){if(world&&track.def===TRACKS[i])return;clearViews();if(world)world.dispose();ti=i;track=new Track(TRACKS[i]);world=buildWorld(scene,track,R);post.bloom=world.th.bloom;skids.clear();drawMapBase()}
function clearViews(){for(const v of views)scene.remove(v.root);views=[];for(const[,m]of shotViews)scene.remove(m);shotViews.clear();if(preview){scene.remove(preview.root);preview=null}}

/* ---------- item models and icons ---------- */
const itemMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.3}),shotViews=new Map(),shotGeo={};
function shotMesh(k){if(!shotGeo[k])shotGeo[k]=k==='paint'?merge([[ball(.55,18,14),'#ff4fa0',[0,0,0],[0,0,0],[1,1.12,1]],[cone(.14,.2,8),'#d9307f',[0,-.68,0]],[ball(.1,8,6),'#ffd9ec',[-.2,.28,.4]]],.2)
  :k==='jam'?merge([[cyl(1.25,1.4,.1,26),'#b3123f',[0,.05,0]],[ball(.6,14,10),'#d11f4f',[.5,.05,.4],[0,0,0],[1,.22,1]],[ball(.5,14,10),'#e2355f',[-.55,.06,-.2],[0,0,0],[1,.25,1]],[cyl(.42,.42,.7,18),'#e8f6ff',[0,.5,0],[0,0,.5]],[cyl(.38,.38,.6,18),'#c81e4c',[.02,.5,0],[0,0,.5]],[cyl(.46,.46,.16,18),'#ffc92e',[-.2,.86,0],[0,0,.5]]],.15)
  :(()=>{const w=new T.BufferGeometry();w.setAttribute('position',new T.Float32BufferAttribute([0,.05,1,1.5,.25,-.35,0,.12,-.3, 0,.05,1,0,.12,-.3,-1.5,.25,-.35, 0,.12,-.3,.4,.05,-1.1,-.4,.05,-1.1, 0,.05,1,0,.12,-.3,1.5,.25,-.35, 0,.05,1,-1.5,.25,-.35,0,.12,-.3, 0,.12,-.3,-.4,.05,-1.1,.4,.05,-1.1],3));w.computeVertexNormals();return merge([[w,'#ff8a2b'],[cone(.13,1.3,8),'#2f86e6',[0,.1,.2],[Math.PI/2,0,0]],[ball(.1,8,6),'#fff',[.12,.18,.65]],[ball(.1,8,6),'#fff',[-.12,.18,.65]],[rbox(.1,.05,.7,.02,1),'#ffd257',[0,.08,-1.4]]],0)})();
  const m=new T.Mesh(shotGeo[k],itemMat);m.castShadow=true;return m}
const S='stroke="#2a2147" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"',IC={
 fizz:`<g transform="rotate(18 32 32)"><rect x="20" y="16" width="24" height="38" rx="6" fill="#ff4f8b" ${S}/><path d="M20 38c6-6 9 4 14 0s6-4 10-1v-9H20z" fill="#fff"/><path d="M24 16l2-6h12l2 6z" fill="#e4e8f2" ${S}/></g><circle cx="50" cy="12" r="4" fill="#ffc92e" ${S}/><circle cx="12" cy="20" r="3" fill="#ffc92e" ${S}/>`,
 paint:`<path d="M32 8c13 0 19 9 19 20S41 48 32 48 13 39 13 28 19 8 32 8z" fill="#ff4fa0" ${S}/><path d="M28 48h8l3 8H25z" fill="#d9307f" ${S}/><ellipse cx="24" cy="20" rx="4" ry="6" fill="#ffd9ec"/>`,
 kite:`<path d="M32 6 58 36 34 32 32 44 30 32 6 36z" fill="#ff8a2b" ${S}/><path d="M32 6v38" ${S}/><path d="M32 44c8 4-6 8 2 14" fill="none" ${S}/><circle cx="28" cy="20" r="2.6" fill="#fff"/><circle cx="36" cy="20" r="2.6" fill="#fff"/>`,
 jam:`<rect x="14" y="20" width="36" height="36" rx="9" fill="#d11f4f" ${S}/><rect x="16" y="9" width="32" height="12" rx="4" fill="#ffc92e" ${S}/><rect x="20" y="31" width="24" height="14" rx="3" fill="#fffaf0"/><circle cx="32" cy="38" r="4" fill="#d11f4f"/>`,
 bubble:`<circle cx="32" cy="32" r="23" fill="#9fe3ff" ${S}/><path d="M17 28c2-7 7-11 13-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="43" cy="43" r="3.4" fill="#fff"/>`,
 gust:`<path d="M10 26h10L42 10v44L20 38H10z" fill="#12a99b" ${S}/><path d="M48 22c5 5 5 15 0 20M54 15c9 9 9 25 0 34" fill="none" ${S}/>`};
IC.fizz3=IC.fizz;const icon=k=>`<svg viewBox="0 0 64 64" aria-label="${ITEMS[k].name}">${IC[k]}</svg>`;

/* ---------- minimap ---------- */
const mc=$('map'),mx=mc.getContext('2d');let mb=document.createElement('canvas'),mt=null;
function mapSize(){const s=mc.clientWidth||124,d=Math.min(devicePixelRatio||1,2);if(mc.width!==s*d){mc.width=mc.height=s*d;drawMapBase()}}
function plot(g,w,h,t,m,draw){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<t.n;i++){a=Math.min(a,t.x[i]);b=Math.max(b,t.x[i]);c=Math.min(c,t.z[i]);d=Math.max(d,t.z[i])}const s=Math.min((w-m*2)/(b-a),(h-m*2)/(d-c)),f=(x,z)=>[w/2-(x-(a+b)/2)*s,h/2-(z-(c+d)/2)*s];
  g.lineJoin='round';const line=(lw,col)=>{g.beginPath();for(let i=0;i<=t.n;i+=3)g.lineTo(...f(t.x[i%t.n],t.z[i%t.n]));g.closePath();g.lineWidth=lw;g.strokeStyle=col;g.stroke()};draw(line);return f}
function drawMapBase(){if(!track||!mc.width)return;mb.width=mc.width;mb.height=mc.height;const g=mb.getContext('2d'),u=mc.width/124;mt=plot(g,mb.width,mb.height,track,9*u,l=>{l(9*u,'#2a2147cc');l(5*u,'#fffaf0')})}
function drawMap(){if(!mt)return;const u=mc.width/124;mx.clearRect(0,0,mc.width,mc.height);mx.drawImage(mb,0,0);for(const k of[...game.order].reverse()){const[x,y]=mt(k.x,k.z);mx.beginPath();mx.arc(x,y,(k===game.mine?7:4.6)*u,0,7);mx.fillStyle=RACERS[k.racer].body;mx.fill();mx.lineWidth=(k===game.mine?3:1.6)*u;mx.strokeStyle=k===game.mine?'#ffc92e':'#fff';mx.stroke()}}

/* ---------- menu ---------- */
function card(){const r=RACERS[racer];$('card').innerHTML=`<b>${r.name}<small>${r.kind}</small></b><div class="st">${[['Speed',r.sp],['Launch',r.ac],['Grip',r.ha]].map(([n,v])=>`<span>${n}</span><i><u style="width:${v*20}%"></u></i>`).join('')}</div>`}
function showPreview(){if(preview)scene.remove(preview.root);preview=makeKart(racer);const q=track.at(-5,0);preview.root.position.set(q.x,q.y,q.z);preview.root.rotation.y=q.yaw;scene.add(preview.root);card()}
function pick(d){racer=(racer+d+8)%8;store.set('racer',racer);snd.start();snd.play('tap');showPreview()}
$('pv').onclick=()=>pick(-1);$('nx').onclick=()=>pick(1);
$('tracks').innerHTML=TRACKS.map((t,i)=>`<button class="tk" data-i="${i}"><canvas width="128" height="92"></canvas><span style="margin:0"><b style="color:var(--ink)">${t.name}</b><span>${t.blurb}</span></span></button>`).join('');
document.querySelectorAll('.tk').forEach((b,i)=>{const c=b.firstChild,g=c.getContext('2d'),th=THEMES[TRACKS[i].theme],q=g.createLinearGradient(0,0,0,92);q.addColorStop(0,th.sky[1]);q.addColorStop(1,th.grass);g.fillStyle=q;g.fillRect(0,0,128,92);plot(g,128,92,new Track(TRACKS[i]),13,l=>{l(11,'#2a214799');l(6,'#fff')});
  b.onclick=()=>{snd.start();snd.play('tap');store.set('track',i);busy(TRACKS[i].name,()=>{loadTrack(i);showPreview();marks()})}});
const marks=()=>document.querySelectorAll('.tk').forEach((b,i)=>b.setAttribute('aria-pressed',i===ti));
$('nm').value=store.get('name','');$('nm').oninput=e=>store.set('name',e.target.value.slice(0,10));const myName=()=>$('nm').value.trim().slice(0,10)||RACERS[racer].name;
function busy(txt,f){const l=$('load');l.textContent=txt;l.classList.remove('off');requestAnimationFrame(()=>setTimeout(()=>{f();l.classList.add('off')},40))}
const clean=(s,d)=>typeof s==='string'?s.slice(0,10)||d:d;
function lobby(){const L=net.list(),free=L.filter(p=>p.ph!=='race'),n=$('net'),on=L.length>0;n.classList.toggle('on',on);
  n.lastChild.textContent=on?`${L.map(p=>clean(p.nm,'Player')).join(', ')} ${free.length?(L.length>1?'are here':'is here'):'racing now'}`:{app:'Looking for iPhones on this Wi-Fi',wifi:'Waiting for another phone on this Wi-Fi',room:net.kind==='room'&&{on:'Connected. Waiting for the other phone',wait:'Connecting',denied:'Can\'t connect. Sign in to Claude on this phone with an account this page is shared with'}[net.roomState()]}[net.kind]||'Solo racing';
  if(net.kind==='code')codeUi(on);
  $('gt').hidden=!free.length;$('gs').className=free.length?'go p':'go'}
/* race codes */
function codeUi(on){const s=net.status,host=net.role==='host',busy=s==='creating'||s==='joining',live=s==='hosting'||s==='on';$('codes').hidden=false;$('mk').hidden=$('cd').hidden=$('jn').hidden=live;$('mk').disabled=$('jn').disabled=busy;$('inv').hidden=!(live&&host);$('lv').hidden=!live;$('inv').textContent=`Code ${net.code}: send link`;
  if(!on)$('net').lastChild.textContent={idle:'Racing a friend? One creates, one joins',creating:'Getting a code',joining:'Joining '+net.code,hosting:`Tell your friend the code ${net.code}`,on:'Connected',failed:{code:'No race with that code',net:'No internet connection to set up the race',blocked:'Found it, but this network blocks phone-to-phone play. Try a hotspot',lost:'Connection lost. Join again'}[net.why]}[s]||''}
net.onStatus=()=>{if(phase==='menu')lobby()};
$('mk').onclick=()=>{snd.start();net.create()};
const joinIt=()=>{const c=$('cd').value.replace(/\D/g,'');snd.start();if(c.length===4){$('cd').blur();net.join(c)}else{$('net').lastChild.textContent='Type the 4-digit code';$('cd').focus()}};
$('jn').onclick=joinIt;$('cd').onkeydown=e=>{if(e.key==='Enter')joinIt()};$('lv').onclick=()=>{net.drop();net.code='';net.role='';net.say('idle')};
$('inv').onclick=async()=>{const url=location.href.split('#')[0]+'#'+net.code;try{if(navigator.share)await navigator.share({title:'Pinwheel GP',text:`Race me! Code ${net.code}`,url});else{await navigator.clipboard.writeText(url);$('inv').textContent='Link copied'}}catch{}};
$('gs').onclick=()=>startRace(false);$('gt').onclick=()=>startRace(true);
function startRace(together){snd.start();const ps=together?net.list().filter(p=>p.ph!=='race').slice(0,7):[],g=[{r:racer,o:me,n:myName()},...ps.map(p=>({r:clamp(p.rc|0,0,7),o:p.id,n:clean(p.nm,'Player')}))];
  const left=RACERS.map((_,i)=>i).filter(i=>!g.some(k=>k.r===i)).sort(()=>Math.random()-.5);const ai=[];while(g.length+ai.length<8){const r=left.pop()??(Math.random()*8|0);ai.push({r,o:'',n:RACERS[r].name})}
  beginRace({id:me+Math.random().toString(36).slice(2,6),host:me,track:ti,grid:[...ai,...g],multi:together})}
function beginRace(r){seen.add(r.id);race=r;busy(TRACKS[r.track].name,()=>{loadTrack(r.track);marks();clearViews();
  game=new Game(track,{grid:r.grid,laps:track.def.laps,boxes:world.boxes,me,isHost:leads,emit:(t,a)=>{if(race.multi)net.event(race.id,t,a)},on:onGame});game.alive=here;for(const b of world.boxes)b.off=0;
  views=game.karts.map(k=>{const v=makeKart(k.racer);scene.add(v.root);return v});if(r.multi)tag();snd.song=r.track;snd.step=0;snd.tempo=1;paused=false;phase='race';shown={};lastBeep=9;over=0;cs=null;
  for(const[i,h]of[['menu',1],['hud',0],['res',1],['pause',1]])$(i).hidden=!!h;document.activeElement?.blur();msg('');$('tip').textContent=matchMedia('(pointer:fine)').matches?'Arrows steer, Space drifts, E uses an item':'Slide your left thumb to steer. Hold Drift through corners, let go to boost.';mapSize();clock=performance.now()})}
const here=id=>{if(id===me)return true;if(!net.alive(id))return game?.t<1;const p=net.peers.get(id).p;return p.rid===race?.id||game?.t<1};
function leads(){if(!race?.multi||race.host===me)return true;if(here(race.host))return false;return!race.grid.some(g=>g.o&&g.o<me&&g.o!==race.host&&here(g.o))}
function toMenu(){phase='menu';game=null;race=null;clearViews();showPreview();marks();for(const[i,h]of[['menu',0],['hud',1],['res',1],['pause',1]])$(i).hidden=!!h;post.boost=0;cam.clearViewOffset()}
$('rm').onclick=$('pq').onclick=toMenu;$('ra').onclick=()=>{const m=race?.multi;$('res').hidden=true;startRace(m&&net.list().some(p=>p.ph!=='race'))};
$('pz').onclick=()=>{paused=!race?.multi;$('pause').hidden=false;$('pause').querySelector('h2').textContent=paused?'Paused':'Race is still running';inp.reset()};$('pr').onclick=()=>{$('pause').hidden=true;paused=false};
$('ps').onclick=()=>{snd.toggle();$('ps').textContent='Sound: '+(snd.mute?'off':'on')};
function tag(){game.karts.forEach((k,i)=>{if(!k.owner||k.owner===me)return;const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='40px Lilita';g.textAlign='center';g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#2a2147';g.strokeText(k.name,128,46);g.fillStyle='#ffc92e';g.fillText(k.name,128,46);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(3.6,.9,1);s.position.y=3.1;s.renderOrder=9;views[i].root.add(s)})}

/* ---------- network ---------- */
net.onEvent=(from,rid,t,a)=>{if(game&&race.multi&&rid===race.id&&race.grid.some(g=>g.o===from)&&a.every(v=>typeof v==='number'||typeof v==='string'))game.handle(t,a)};
net.onPacket=(id,p)=>{const r=p.rc2;if(r&&typeof r.id==='string'&&Array.isArray(r.grid)&&r.grid.length===8&&!seen.has(r.id)&&r.grid.some(g=>g?.o===me)&&TRACKS[r.track]){
    const free=phase==='menu'||over>0||(race?.multi&&game?.t<0&&r.host<me);if(free&&r.t<4){beginRace({id:r.id.slice(0,20),host:id,track:r.track,multi:true,grid:r.grid.map(g=>({r:clamp(g?.r|0,0,7),o:clean(g?.o,''),n:clean(g?.n,'Player')}))})}}
  if(game&&race?.multi&&p.rid===race.id){game.unpack(p.k,id,id===race.host||!here(race.host));if(id===race.host&&r&&Number.isFinite(r.t)){const d=r.t+.04-game.t;if(Math.abs(d)>.5)game.t+=d;else game.t+=d*.08}}};
function publish(){const s=net.state={nm:myName(),rc:racer,ph:phase==='race'&&!over?'race':'menu'};if(game&&race.multi){s.rid=race.id;s.k=game.pack();if(leads())s.rc2={id:race.id,host:race.host,track:race.track,grid:race.grid,t:+game.t.toFixed(3)}}net.tick(phase==='race'&&race?.multi)}

/* ---------- controls ---------- */
const keys={},inp={steer:0,drift:false,brake:false,item:false,tx:0,reset(){this.tx=0;this.drift=this.brake=this.item=false;for(const k in keys)keys[k]=false}};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||phase!=='race')return;keys[e.code]=true;if((e.code==='KeyE'||e.code==='ShiftLeft')&&!e.repeat)inp.item=true;if(e.code==='Escape')$('pz').click();if(/Arrow|Space/.test(e.code))e.preventDefault()});addEventListener('keyup',e=>keys[e.code]=false);
{const st=$('st'),kn=$('kn'),dot=kn.firstChild;let id=null,ox=0;const rest=()=>{const h=st.clientHeight||200;kn.style.left='52%';kn.style.top=h*.70+'px';dot.style.transform=''};rest();addEventListener('resize',rest);
 const mv=e=>{if(e.pointerId!==id)return;let d=e.clientX-ox;if(Math.abs(d)>62){ox+=d-Math.sign(d)*62;d=Math.sign(d)*62}const a=Math.abs(d)/56;inp.tx=Math.sign(d)*Math.min(1,a<.07?0:Math.pow(a,1.15));dot.style.transform=`translateX(${clamp(d,-46,46)}px)`};
 st.addEventListener('pointerdown',e=>{id=e.pointerId;ox=e.clientX;st.setPointerCapture?.(id);const r=st.getBoundingClientRect();kn.style.left=e.clientX-r.left+'px';kn.style.top=e.clientY-r.top+'px';mv(e);e.preventDefault()});st.addEventListener('pointermove',mv);for(const n of['pointerup','pointercancel','lostpointercapture'])st.addEventListener(n,e=>{if(e.pointerId===id){id=null;inp.tx=0;rest()}});
 for(const[b,k]of[['bd','drift'],['bb','brake'],['bi','item']]){const el=$(b);el.addEventListener('pointerdown',e=>{el.setPointerCapture?.(e.pointerId);el.classList.add('dn');inp[k]=true;e.preventDefault()});for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,()=>{el.classList.remove('dn');if(k!=='item')inp[k]=false})}
 for(const n of['touchmove','gesturestart','contextmenu','dblclick'])document.addEventListener(n,e=>{if(!e.target.closest?.('#side,.box'))e.preventDefault()},{passive:false})}
function readInput(k){const kb=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);k.inp.steer=kb||inp.tx;k.inp.drift=inp.drift||!!keys.Space;k.inp.brake=inp.brake||!!keys.ArrowDown||!!keys.KeyS;if(inp.item){k.inp.item=true;inp.item=false}}

/* ---------- reactions ---------- */
let msgT=0;function msg(t,c){const m=$('msg');m.textContent=t;m.style.color=c||'';m.classList.remove('a');void m.offsetWidth;if(t)m.classList.add('a')}
const DR=['#7ff3ff','#46e3ff','#ff6ad5','#ffd23a'];let shake=0;
const near=k=>{const m=game?.mine;return m?clamp(1-Math.hypot(k.x-m.x,k.z-m.z)/60,0,1):0};
function onGame(t,k,x,y){const mine=k===game?.mine;
  if(t==='boost'){if(mine){snd.play('boost');kick=1}}
  else if(t==='charge'){if(mine)snd.play('charge',x)}else if(t==='hop'){if(mine)snd.play('hop')}else if(t==='trick'){if(mine)snd.play('trick');fx.burst(k.x,k.y+1.4,k.z,14,['#ffd23a','#ff6ad5','#46e3ff'],5,.4,1)}
  else if(t==='land'){for(let i=0;i<10;i++)dust(k,1.4);if(mine){snd.play('land');shake=.2}}
  else if(t==='hit'){fx.burst(k.x,k.y+1,k.z,30,x==='paint'?['#ff4fa0','#ffd9ec','#ff86c4']:x==='jam'?['#d11f4f','#ff7a9a']:['#fff','#ffd23a','#ff8a2b'],8,.5);if(mine){snd.play('hit');shake=.6}else if(near(k)>.4)snd.play('hit')}
  else if(t==='block'){fx.burst(k.x,k.y+1,k.z,26,['#bff1ff','#fff'],8,.4,1);if(mine)snd.play('block')}
  else if(t==='wall'){if(mine){snd.play('wall');shake=Math.min(.4,x*.02)}for(let i=0;i<6;i++)fx.add(k.x,k.y+.6,k.z,(Math.random()-.5)*7,Math.random()*4,(Math.random()-.5)*7,.4,.22,.05,'#ffd27a',.9,1,9)}
  else if(t==='bump'){if(k===game.mine||x===game.mine){snd.play('wall');shake=.15}}
  else if(t==='box'){fx.burst(k.x,k.y+1.5,k.z,18,['#ff4f6d','#ffc92e','#2cc9b5','#7a62f2'],6,.42);if(x===game.mine)snd.play('box')}
  else if(t==='item')snd.play('item');else if(t==='shield'){if(mine)snd.play('shield')}
  else if(t==='shot'){if(near(x)>.2)snd.play('shot')}else if(t==='gust'){for(let i=0;i<44;i++){const a=i/44*6.283;fx.add(k.x,k.y+.8,k.z,Math.cos(a)*30,1,Math.sin(a)*30,.7,.7,2.6,'#e6fffb',.6)}if(near(k)>.2)snd.play('gust')}
  else if(t==='pop'){fx.burst(k.x,k.y+.3,k.z,12,k.kind==='paint'?['#ff4fa0','#ffd9ec']:['#fff','#ff8a2b'],5,.35)}
  else if(t==='lap'){if(mine){snd.play('lap');const last=x===game.laps;msg(last?'Final lap':'Lap '+x);if(last)snd.tempo=1.14}}
  else if(t==='fin'){if(mine){game.rank();snd.play('fin');msg(k.rank===1?'Winner!':NAMES[k.rank-1]+' place');over=game.t;for(let i=0;i<5;i++)fx.burst(k.x+(Math.random()-.5)*7,k.y+3,k.z+(Math.random()-.5)*7,22,['#ff4f6d','#ffc92e','#2cc9b5','#7a62f2'],8,.4)}}}
const DUST={cove:'#e8d9b0',canyon:'#e2a071',aurora:'#ffffff'};
function dust(k,s=1){const r=Math.random;fx.add(k.x+(r()-.5)*1.6-Math.sin(k.yaw)*1.1,k.y+.25,k.z+(r()-.5)*1.6-Math.cos(k.yaw)*1.1,(r()-.5)*2*s,.9+r()*1.4,(r()-.5)*2*s,.5+r()*.4,.45,1.5,DUST[track.def.theme],.42)}

/* ---------- drawing the karts ---------- */
const up=new T.Vector3(),ax=new T.Vector3();
function drawKart(k,v,dt,t){v.root.position.set(k.x,k.y,k.z);v.root.rotation.y=k.yaw;const T0=track,f=wrapPi(k.yaw-(k.tyaw??k.yaw));
  // sit on the slope
  const a=T0.at(k.s+1.3,k.lat,{}),b=T0.at(k.s-1.3,k.lat,{}),pitch=k.ground?-Math.atan2(a.y-b.y,2.6)*Math.cos(f):clamp(-k.vy*.03,-.25,.25),roll=k.ground?-Math.atan(T0.bank[k.hint<0?0:k.hint]||0):0;v.root.rotation.x=damp(v.root.rotation.x,pitch,14,dt);v.root.rotation.z=damp(v.root.rotation.z,roll,10,dt);
  v.dy=damp(v.dy||0,-k.drift*.44-k.steer*.06*(k.drift?0:1),9,dt);if(k.spin>0)v.sp=(v.sp||0)+dt*13;else if(v.sp){v.sp=v.sp%6.283;v.sp=v.sp>.25?v.sp+dt*13:0;if(v.sp>6.283)v.sp=0}
  if(k.trick){v.tr=(v.tr||0)+dt*11;if(v.tr>6.283)v.tr=6.283}else v.tr=0;v.body.rotation.y=v.dy+(v.sp||0);v.lean.rotation.y=v.tr||0;
  v.lean.rotation.z=damp(v.lean.rotation.z,k.steer*.07+k.drift*.05,8,dt);v.lean.rotation.x=damp(v.lean.rotation.x,k.boost>0?-.1:k.inp.brake?.05:0,7,dt);v.lean.position.y=Math.sin(t*46+k.i)*.008+(k.off?Math.sin(t*31+k.i*2)*.045:0)+(k.spin>0?.12:0);
  v.drv.rotation.z=damp(v.drv.rotation.z,-k.steer*.13-k.drift*.1,7,dt);v.head.rotation.y=damp(v.head.rotation.y,-k.steer*.42-k.drift*.15,7,dt);v.head.rotation.z=-v.drv.rotation.z*.6;v.sw.rotation.z=damp(v.sw.rotation.z,k.steer*1.2,12,dt);
  v.spin+=k.v*dt/.5;v.wheels.forEach((w,i)=>{w.children[0].rotation.x=v.spin;w.rotation.y=i<2?-k.steer*.4+k.drift*.35:0});
  v.bub.visible=k.shield>0;if(v.bub.visible){const s=1+Math.sin(t*7)*.03;v.bub.scale.set(s,2-s,s);v.bub.material.opacity=k.shield<2&&Math.sin(t*20)>0?.12:.32}
  for(const m of v.flames){m.visible=k.boost>0;if(m.visible)m.scale.set(1+Math.random()*.3,1+Math.random()*.3,.9+Math.random()*.7)}
  // tyres
  const sy=k.yaw+v.dy,fx1=Math.sin(sy),fz=Math.cos(sy),rx=-fz,rz=fx1,far=game?.mine?Math.hypot(k.x-game.mine.x,k.z-game.mine.z):0;if(far>70)return;
  const slide=k.ground&&(k.drift||k.spin>0)&&k.v>5;for(const s of[-1,1]){const wx=k.x+rx*s*.95-fx1*.85,wz=k.z+rz*s*.95-fz*.85;skids.mark(k.i*2+(s>0),wx,k.y,wz,rx,rz,!!slide&&!k.off);
    if(k.drift&&k.ground){const l=k.level;if(l||Math.random()<.4)for(let j=0;j<(l?2:1);j++)fx.add(wx,k.y+.14,wz,-fx1*4+rx*s*3*Math.random()+(Math.random()-.5)*3,1.4+Math.random()*3.4,-fz*4+rz*s*3*Math.random()+(Math.random()-.5)*3,.25+Math.random()*.2,l?.34:.2,.05,DR[l],1,1,11);if(Math.random()<.35)dust(k,.7)}
    if(k.off&&k.v>6&&Math.random()<.5)dust(k);if(k.boost>0)fx.add(wx+rx*-s*.6,k.y+.75,wz+rz*-s*.6,(Math.random()-.5)*2,Math.random(),(Math.random()-.5)*2,.25+Math.random()*.15,.6,.1,Math.random()<.5?'#ff8a2b':'#ffd23a',.9,1)}
  if(game&&game.t<0&&Math.random()<.3||k.v<14&&Math.random()<.1)fx.add(k.x-fx1*1.8,k.y+.95,k.z-fz*1.8,-fx1*1.5,.8,-fz*1.5,.6,.2,.75,'#ffffff',.3)}
function drawShots(t){const live=new Set();for(const s of game.shots){live.add(s.id);let m=shotViews.get(s.id);if(!m){m=shotMesh(s.kind);scene.add(m);shotViews.set(s.id,m)}m.position.set(s.x,s.y,s.z);m.rotation.y=s.yaw;if(s.kind==='paint'){m.position.y+=Math.abs(Math.sin(s.t*8))*.7;m.rotation.x=s.t*9;m.scale.setScalar(1.15)}else if(s.kind==='jam')m.scale.setScalar(Math.min(1,s.t*4));else{m.rotation.z=Math.sin(s.t*9)*.3;m.position.y+=Math.sin(s.t*5)*.2;fx.add(s.x,s.y,s.z,0,0,0,.4,.4,.05,'#ffb070',.6,1)}}
  for(const[id,m]of shotViews)if(!live.has(id)){scene.remove(m);shotViews.delete(id)}}

/* ---------- camera ---------- */
let cs=null,kick=0;const look=new T.Vector3();
function camera(k,dt,t){const port=cam.aspect<1;kick=Math.max(0,kick-dt*1.4);shake=Math.max(0,shake-dt);
  const D=port?7.4:5.9,H=port?3.5:2.55;if(!cs)cs={yaw:k.yaw,x:k.x,y:k.y,z:k.z,f:62,d:D};
  const back=keys.KeyC?Math.PI:0;cs.yaw=wrapPi(cs.yaw+wrapPi(k.yaw-k.drift*.16-cs.yaw)*(1-Math.exp(-6.2*dt)));cs.y=damp(cs.y,k.y,k.ground?12:6,dt);cs.x=k.x;cs.z=k.z;cs.d=damp(cs.d,D+(k.boost>0?1.0:0)-(k.inp.brake?.6:0),4,dt);
  let yaw=cs.yaw+back,d=cs.d,h=H;
  if(game.t<0){const u=smooth(-4,-1.3,game.t);yaw+=(1-u)*2.5;d+=(1-u)*3.5;h+=(1-u)*1.2}
  if(over){const u=smooth(0,2.2,game.t-over);yaw+=u*2.6+Math.max(0,game.t-over-1.5)*.13;d+=u*1.4;h-=u*.7}
  cam.position.set(k.x-Math.sin(yaw)*d,cs.y+h,k.z-Math.cos(yaw)*d);const gy=track.at(k.s-d*Math.cos(yaw-(k.tyaw??yaw)),clamp(k.lat,-8,8),{}).y;cam.position.y=Math.max(cam.position.y,gy+1.3);
  look.set(k.x+Math.sin(yaw)*3.2*(over?0:1),cs.y+1.35,k.z+Math.cos(yaw)*3.2*(over?0:1));cam.lookAt(look);cam.rotateZ(k.steer*-.018-k.drift*.022);
  if(shake>0){cam.position.x+=(Math.random()-.5)*shake*.5;cam.position.y+=(Math.random()-.5)*shake*.5}
  cs.f=damp(cs.f,(port?76:62)+clamp(k.v/30,0,1)*6+(k.boost>0?13:0),5,dt);cam.fov=cs.f;post.boost=damp(post.boost,k.boost>0?.5:k.tow?.2:0,6,dt);
  if(over&&innerWidth>innerHeight)cam.setViewOffset(innerWidth,innerHeight,innerWidth*.17,0,innerWidth,innerHeight);else cam.clearViewOffset();cam.updateProjectionMatrix()}
function menuCamera(t){const q=preview.root.position,a=track.at(-5,0).yaw+.55+Math.sin(t*.22)*.5,port=cam.aspect<1,d=port?9.6:6.4;cam.position.set(q.x+Math.sin(a)*d,q.y+2.0,q.z+Math.cos(a)*d);cam.lookAt(q.x,q.y+1.15,q.z);cam.fov=port?58:46;const w=innerWidth,h=innerHeight;cam.setViewOffset(w,h,port?0:w*.17,port?h*.25:0,w,h);cam.updateProjectionMatrix()}

/* ---------- HUD ---------- */
let shown={},lastBeep=9,over=0;const set=(id,v,f)=>{if(shown[id]!==v){shown[id]=v;f?f(v):$(id).textContent=v;return true}};
function hud(t){const k=game.mine;set('pos',k.rank,v=>{const p=$('pos'),n=NAMES[v-1];p.innerHTML=`${n[0]}<sup>${n.slice(1)}</sup>`;p.style.color=v===1?'#ffc92e':v<4?'#fff':'#ffd9c2';p.classList.remove('pop');void p.offsetWidth;p.classList.add('pop')});
  set('lap',`Lap ${clamp(Math.floor(k.dist/track.len)+1,1,game.laps)}/${game.laps}`);set('time',fmt(k.fin||Math.max(0,game.t)));
  const rolling=k.roul>0,kinds=Object.keys(IC),show=rolling?kinds[(t*13|0)%6]:k.item;if(set('it',(show||'')+k.uses,()=>{$('bi').innerHTML=show?icon(show)+(show==='fizz3'&&!rolling?`<em>${k.uses}</em>`:''):'';$('bi').classList.toggle('has',!!show&&!rolling)})&&rolling)snd.play('roll');
  if(game.t>5&&!rolling)set('tip',k.wrong>1?'Wrong way, turn around':k.item&&game.t<60?`${ITEMS[k.item].name}: ${ITEMS[k.item].tip.toLowerCase()}`:'');
  const c=Math.ceil(-game.t);if(game.t<0&&c!==lastBeep&&c<=3){lastBeep=c;msg(String(c));snd.play('beep')}if(game.t>=0&&lastBeep!==-1){lastBeep=-1;msg('Go!','#7dffb0');snd.play('go');
    if(k.inp.drift){game.boostKart(k,1.1)}}
  drawMap();if(over&&game.t-over>2.6){if($('res').hidden){$('res').hidden=false;$('hud').hidden=true}const key=game.order.map(k=>k.i+':'+k.fin).join();set('res',key,()=>{$('res').querySelector('h2').textContent=k.rank===1?'You won the race':`You finished ${NAMES[k.rank-1]}`;
    $('tab').replaceChildren(...game.order.map((o,i)=>{const d=document.createElement('div'),b=document.createElement('b'),n=document.createElement('span'),e=document.createElement('span');b.textContent=i+1;n.textContent=o.name;e.textContent=o.fin?fmt(o.fin):'racing';if(o===k)d.className='me';d.append(b,n,e);return d}))})}}

/* ---------- main loop ---------- */
let last=performance.now(),lob=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.1,(now-last)/1000);last=now;if(dt<=0||!world)return;const t=now/1000;adapt(dt);
  if(phase==='race'&&game){if(!paused){const n=Math.ceil(dt/(1/60)-.05)||1,m=game.mine;readInput(m);for(let i=0;i<n&&game;i++)game.step(dt/n);if(!game)return;game.karts.forEach((k,i)=>drawKart(k,views[i],dt,t));drawShots(t);camera(m,dt,t);hud(t);fx.update(dt);skids.update(dt)}
    const m=game.mine;snd.engine(m.v,m.boost>0,!paused&&!over,m.drift&&m.ground?.12:0,m.off);snd.music(!paused);world.update(t,cam,m)}
  else if(preview){menuCamera(t);preview.wheels[0].rotation.y=preview.wheels[1].rotation.y=Math.sin(t*.8)*.35;preview.head.rotation.y=Math.sin(t*.8)*.3;preview.drv.position.y=Math.abs(Math.sin(t*3))*.025;fx.update(dt);snd.engine(0,0,false,0,0);snd.music(true);world.update(t,cam,preview.root.position);if((lob+=dt)>.4){lob=0;lobby()}}
  publish();post.render(scene,cam,t)}
/* keep the link up if a phone throttles drawing */
setInterval(()=>{if(performance.now()-last>300&&!document.hidden)publish()},300);
document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)snd.c?.suspend?.();else{snd.c?.resume?.();if(net.kind==='code')net.wake()}});
document.fonts?.load('20px Lilita').catch(()=>{}).finally(()=>{size();loadTrack(ti);showPreview();marks();$('menu').hidden=false;lobby();$('load').classList.add('off');requestAnimationFrame(frame);net.start().then(()=>{lobby();const c=location.hash.slice(1);if(net.kind==='code'&&/^\d{4}$/.test(c)){history.replaceState(null,'',location.pathname);net.join(c)}})});
window.__pw={get game(){return game},net,cam,post,R,get race(){return race},inp,keys,step(n,dt=1/60){for(let i=0;i<n;i++)game.step(dt)},startRace,scene};
