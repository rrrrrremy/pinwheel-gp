import * as T from '../vendor/three.module.min.js';
import {merge,rbox,ball,cyl,cone,tor,caps} from './util.js';
const PI=Math.PI;
/* Eight original racers. sp/ac/ha = speed, acceleration, handling (sum is constant) */
export const RACERS=[
 {name:'Juniper',kind:'Fox',fur:'#f0803a',belly:'#fff1dc',dark:'#4a2c2a',suit:'#1fa59b',body:'#17a398',trim:'#ffd257',ear:'point',tail:'bush',nose:'snout',shape:0,sp:3,ac:3,ha:3},
 {name:'Otis',kind:'Otter',fur:'#8a5a3c',belly:'#f0d9b8',dark:'#3a2620',suit:'#ff9a3c',body:'#ff8a2b',trim:'#fff4d8',ear:'nub',tail:'long',nose:'pad',shape:1,sp:2,ac:4,ha:3},
 {name:'Clementine',kind:'Calico cat',fur:'#fff3e2',belly:'#ffffff',dark:'#e8873a',suit:'#ec4f86',body:'#f0508c',trim:'#fff',ear:'point',tail:'long',nose:'tiny',shape:2,patch:'#e8873a',sp:3,ac:2,ha:4},
 {name:'Bramble',kind:'Hedgehog',fur:'#e9c79c',belly:'#fff0d8',dark:'#5b4238',suit:'#58b04a',body:'#6cbf3f',trim:'#ffe9a8',ear:'round',tail:'none',nose:'snout',shape:1,spikes:'#6b4e40',sp:2,ac:3,ha:4},
 {name:'Fennel',kind:'Axolotl',fur:'#ffb3c7',belly:'#ffe3ea',dark:'#d9517f',suit:'#7a62f2',body:'#8468f5',trim:'#a8f0e4',ear:'gill',tail:'fin',nose:'none',shape:2,sp:2,ac:5,ha:2},
 {name:'Tuck',kind:'Badger',fur:'#6d7486',belly:'#f7f4ee',dark:'#2d3040',suit:'#d94a3d',body:'#3f4a6e',trim:'#ff6b4a',ear:'round',tail:'nub',nose:'snout',shape:0,stripe:'#2d3040',sp:5,ac:2,ha:2},
 {name:'Pilot',kind:'Puffin',fur:'#2f3550',belly:'#ffffff',dark:'#2f3550',suit:'#3f8fe0',body:'#2f86e6',trim:'#ffcf3a',ear:'none',tail:'none',nose:'beak',shape:2,sp:4,ac:3,ha:2},
 {name:'Moose',kind:'Actually a moose',fur:'#9a6440',belly:'#d9b48a',dark:'#5a3a28',suit:'#f2c230',body:'#f2b51f',trim:'#6b3d2a',ear:'antler',tail:'nub',nose:'muzzle',shape:0,sp:4,ac:2,ha:3}];

let paint,soft,glass;
export function mats(){if(paint)return;
  paint=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.32,metalness:.05,clearcoat:.8,clearcoatRoughness:.12});
  soft=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
  // soft rim light gives fur its rounded, toy-like read
  soft.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float rm=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);outgoingLight+=diffuseColor.rgb*rm*.75;\n#include <opaque_fragment>')};
  glass=new T.MeshPhysicalMaterial({color:'#bfeaff',roughness:.05,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false,emissive:'#7fd8ff',emissiveIntensity:.35})}

function wheel(trim){const p=[[tor(.29,.17,12,24),'#2b2a35',[0,0,0],[0,PI/2,0]],[cyl(.24,.24,.27,18),trim,[0,0,0],[0,0,PI/2]],[cyl(.1,.1,.33,12),'#fffaf0',[0,0,0],[0,0,PI/2]]];
  for(let i=0;i<5;i++){const a=i*PI*.4;for(const s of[-1,1])p.push([ball(.045,5,4),'#5d5a6e',[s*.14,Math.sin(a)*.17,Math.cos(a)*.17]])}
  for(let i=0;i<16;i++){const a=i*PI/8;p.push([new T.BoxGeometry(.26,.05,.1),'#1f1e28',[0,Math.sin(a)*.452,Math.cos(a)*.452],[-a+PI/2,0,0]])}return merge(p,.15)}

function chassis(r){const b=r.body,t=r.trim,m='#8b90a5',p=[];
  p.push([rbox(1.02,.2,2.1,.1,3),'#3a3b4c',[0,.32,0]]);
  if(r.shape===0){ // touring: long bonnet, big arches
    p.push([rbox(1.0,.46,1.05,.22,5,(x,y,z)=>[x*(1-Math.max(0,z)*.42),y*(1-Math.max(0,z)*.5),z]),b,[0,.58,.78]]);
    p.push([rbox(.26,.06,1.0,.03,2),t,[0,.80,.72],[.17,0,0]]);
    for(const s of[-1,1]){p.push([rbox(.3,.42,1.1,.15,4),b,[s*.55,.55,-.1]],[rbox(.44,.16,.86,.08,3,(x,y,z)=>[x,y-z*z*.55,z]),b,[s*.76,.98,-.72]],[rbox(.36,.13,.66,.065,3,(x,y,z)=>[x,y-z*z*.7,z]),b,[s*.72,.82,.84]])}
    p.push([rbox(1.5,.1,.42,.05,3),t,[0,1.42,-1.12],[-.18,0,0]],[rbox(.08,.55,.24,.03,1),m,[.45,1.15,-1.05]],[rbox(.08,.55,.24,.03,1),m,[-.45,1.15,-1.05]]);
  }else if(r.shape===1){ // buggy: roll hoop, round nose
    p.push([ball(1,22,16),b,[0,.6,.72],[0,0,0],[.6,.36,.66]],[tor(.44,.07,8,22),t,[0,.62,1.02],[.15,0,0],[1,.6,1]]);
    for(const s of[-1,1])p.push([caps(.17,.95,5,12),b,[s*.6,.5,-.05],[PI/2,0,0]],[rbox(.46,.12,.6,.06,3,(x,y,z)=>[x,y-z*z*.8,z]),t,[s*.76,1.0,-.72]],[rbox(.38,.1,.5,.05,3,(x,y,z)=>[x,y-z*z*.9,z]),t,[s*.72,.84,.84]]);
    p.push([tor(.52,.065,8,20,PI),m,[0,.95,-.78]],[cyl(.065,.065,.5,8),m,[.52,.72,-.78]],[cyl(.065,.065,.5,8),m,[-.52,.72,-.78]]);
  }else{ // sprinter: needle nose, side pods
    p.push([rbox(.78,.4,1.5,.19,5,(x,y,z)=>[x*(1-Math.max(0,z)*.55),y*(1-Math.max(0,z)*.42)-Math.max(0,z)*.08,z]),b,[0,.55,.68]],[ball(.19,14,10),t,[0,.44,1.42]]);
    p.push([rbox(1.5,.07,.34,.035,2),t,[0,.36,1.32]]);
    for(const s of[-1,1])p.push([rbox(.36,.36,1.05,.17,5,(x,y,z)=>[x*(1+Math.min(0,z)*.4),y,z]),b,[s*.62,.52,-.1]],[rbox(.07,.24,.4,.03,2),b,[s*.76,.44,1.3]],[cyl(.13,.13,.06,14),'#2b2a35',[s*.62,.54,.44],[PI/2,0,0]],[rbox(.08,.4,.6,.04,2,(x,y,z)=>[x,y,z-y*.4]),t,[s*.34,1.12,-1.02]]);
  }
  // seat, engine, pipes, bumper, lamps, steering column
  p.push([rbox(.78,.72,.2,.1,4),'#443f58',[0,.92,-.52],[-.16,0,0]],[rbox(.74,.16,.62,.08,3),'#443f58',[0,.55,-.2]],[rbox(.6,.42,.42,.08,3),m,[0,.66,-.88]]);
  for(let i=0;i<4;i++)p.push([rbox(.66,.035,.46,.015,1),'#5e6278',[0,.54+i*.09,-.88]]);
  for(const s of[-1,1]){p.push([cyl(.085,.07,.62,14),'#d7dbe8',[s*.26,.72,-1.2],[PI/2-.32,0,0]],[tor(.1,.03,8,16),'#f4f6ff',[s*.26,.82,-1.49],[-.32,0,0]],[cyl(.066,.066,.03,12),'#2b2028',[s*.26,.815,-1.475],[PI/2-.32,0,0]]);
    p.push([ball(.11,14,10),'#fff6cf',[s*.3,.6,r.shape===2?1.02:1.24],[0,0,0],[1,1,.6]],[rbox(.22,.1,.06,.03,2),'#ff4a4a',[s*.42,.46,-1.09]]);
    for(const z of[.84,-.72])p.push([cyl(.055,.055,.5,8),m,[s*.55,.4,z],[0,0,PI/2]])}
  if(r.shape!==2)p.push([caps(.07,1.0,4,10),'#d7dbe8',[0,.36,1.28],[0,0,PI/2]]);p.push([caps(.07,.9,4,10),'#d7dbe8',[0,.36,-1.14],[0,0,PI/2]]);
  p.push([cyl(.03,.03,.5,8),m,[0,.86,.3],[-.9,0,0]]);return merge(p,.28)}

function torso(r){const p=[[caps(.27,.26,6,16),r.suit,[0,.98,-.2],[-.08,0,0],[1.05,1,.95]],[ball(.2,14,10),r.belly,[0,1.02,-.0],[0,0,0],[.9,1.1,.5]]];
  for(const s of[-1,1]){p.push([caps(.105,.3,5,10),r.suit,[s*.31,1.06,.06],[1.15,0,s*.3]],[ball(.125,12,9),'#fffaf0',[s*.2,.98,.36]],[caps(.12,.28,5,10),r.suit,[s*.19,.72,.12],[PI/2-.1,0,0]],[ball(.14,12,9),r.dark,[s*.19,.7,.38],[0,0,0],[1,.85,1.35]])}
  // scarf
  p.push([tor(.21,.075,8,18),r.trim,[0,1.26,-.18],[PI/2,0,0]]);
  if(r.tail==='bush')p.push([ball(.2,14,10),r.fur,[.32,.95,-.72],[.5,0,-.4],[1,1.9,1]],[ball(.15,12,9),r.belly,[.45,1.24,-.84],[.5,0,-.4],[1,1.3,1]]);
  if(r.tail==='long')p.push([caps(.075,.6,4,8),r.patch||r.fur,[.36,.98,-.72],[-.6,0,-.45]]);
  if(r.tail==='fin')p.push([ball(.3,14,10),r.fur,[.3,.95,-.74],[.6,0,-.3],[.28,1.5,.8]]);
  if(r.spikes)for(let i=0;i<16;i++)p.push([cone(.09,.3,5),r.spikes,[Math.cos(i*2.4)*.2,.9+i*.022,-.42-Math.sin(i*1.7)*.05],[-1.9,Math.cos(i*2.4)*-.8,0]]);
  return merge(p,.3)}
const steering=()=>merge([[tor(.2,.035,8,22),'#2b2a35'],[rbox(.36,.05,.04,.02,1),'#2b2a35'],[ball(.06,10,8),'#ffcf3a']],.1);

function head(r){const f=r.fur,p=[[ball(.43,26,20),f,[0,0,0],[0,0,0],[1.06,.95,.98]]];const eyeY=.06,ez=.36;
  // helmet
  p.push([new T.SphereGeometry(.475,28,12,0,PI*2,0,PI*.42),r.body,[0,.03,-.04],[-.28,0,0],[1.06,.98,1.02]],[tor(.462,.035,8,30),r.trim,[0,.14,-.085],[PI/2-.28,0,0],[1.06,1.02,1]],[rbox(.17,.03,.62,.015,2,(x,y,z)=>[x,y-z*z*.95,z]),r.trim,[0,.515,-.13],[-.28,0,0]]);
  for(const s of[-1,1]){
    p.push([ball(.135,16,12),'#ffffff',[s*.165,eyeY,ez-.03],[0,s*.25,0],[.88,1.22,.6]],[ball(.085,14,10),'#33241f',[s*.158,eyeY,ez+.045],[0,s*.25,0],[.88,1.3,.5]],[ball(.03,8,6),'#ffffff',[s*.158+.028,eyeY+.05,ez+.085]]);
    p.push([caps(.018,.11,3,6),r.dark,[s*.17,eyeY+.185,ez+.0],[.3,0,PI/2+s*.18]]);
    p.push([ball(.075,10,8),r.kind==='Axolotl'?'#ff7fa5':'#ffb09a',[s*.3,-.12,.27],[0,s*.6,0],[1,.65,.4]]);
    if(r.ear==='point')p.push([cone(.16,.4,14),r.patch&&s>0?r.patch:f,[s*.29,.5,-.08],[-.1,0,-s*.32],[1,1,.55]],[cone(.09,.26,12),r.dark,[s*.29,.49,-.02],[-.1,0,-s*.32],[1,1,.45]]);
    if(r.ear==='nub')p.push([ball(.1,12,9),f,[s*.42,.2,-.02]],[ball(.055,10,8),r.dark,[s*.44,.2,.05]]);
    if(r.ear==='round')p.push([ball(.15,14,10),f,[s*.36,.38,-.1],[0,0,0],[1,1,.6]],[ball(.09,12,9),r.dark,[s*.37,.39,-.03],[0,0,0],[1,1,.5]]);
    if(r.ear==='gill')for(let k=0;k<3;k++)p.push([caps(.05,.3,4,8),r.dark,[s*(.5+.03*(1-Math.abs(k-1))),.16-k*.15,-.1],[.2,0,-s*(PI/2-(1-k)*.5)]],[ball(.07,8,6),'#ff86ac',[s*(.7),.26-k*.25,-.13]]);
    if(r.ear==='antler'){p.push([ball(.1,10,8),f,[s*.45,.2,-.08],[0,0,s*.4],[1.7,.8,.6]],[caps(.05,.24,4,8),'#e8cfa4',[s*.36,.52,-.1],[0,0,-s*.8]]);p.push([rbox(.42,.24,.07,.035,3),'#e8cfa4',[s*.66,.68,-.1],[0,0,s*.35]]);for(let k=0;k<3;k++)p.push([cone(.055,.24,7),'#f2dfbb',[s*(.53+k*.16),.84+k*.035,-.1],[0,0,-s*(k-.6)*.25]])}
    if(r.stripe)p.push([rbox(.13,.5,.05,.025,3,(x,y,z)=>[x,y,z-y*y*.55]),r.stripe,[s*.17,.02,.39],[0,s*.25,0],[1.35,1,.35]]);
  }
  if(r.stripe)p.push([ball(.3,16,12),'#ffffff',[0,-.05,.17],[0,0,0],[.62,1.05,.92]]);
  const nz={snout(){p.push([ball(.2,16,12),r.belly,[0,-.13,.4],[0,0,0],[1.0,.72,1.15]],[ball(.065,10,8),'#2a1d22',[0,-.06,.62],[0,0,0],[1.2,.85,.8]])},
   pad(){for(const s of[-1,1])p.push([ball(.135,14,10),r.belly,[s*.09,-.13,.38]]);p.push([ball(.075,10,8),'#2a1d22',[0,-.045,.49],[0,0,0],[1.3,.8,.7]]);for(const s of[-1,1])for(const k of[-1,1])p.push([cyl(.007,.007,.26,4),'#fff',[s*.29,-.13+k*.025,.42],[0,s*-.4,PI/2+k*.16*s]])},
   tiny(){for(const s of[-1,1]){p.push([ball(.1,12,9),r.belly,[s*.07,-.12,.39]]);for(const k of[-1,1])p.push([cyl(.007,.007,.28,4),'#b98a6c',[s*.3,-.12+k*.03,.38],[0,s*-.4,PI/2+k*.18*s]])}p.push([ball(.042,8,6),'#ec6f92',[0,-.065,.475]],[ball(.2,14,10),r.patch,[.24,.17,.18],[0,0,0],[.9,.8,.85]])},
   none(){p.push([tor(.13,.017,6,16,PI),'#a8335f',[0,-.09,.405],[.2,0,PI]])},
   beak(){p.push([ball(.33,20,14),'#ffffff',[0,-.07,.14],[0,0,0],[1.08,.92,.9]],[rbox(.2,.27,.42,.09,4,(x,y,z)=>[x*(1-Math.max(0,z+.1)*1.1),y*(1-Math.max(0,z)*1.6)-Math.max(0,z)*.25,z]),'#ff8a2b',[0,-.1,.55]],[rbox(.215,.29,.09,.04,3),'#ffd257',[0,-.09,.44]],[rbox(.205,.25,.06,.03,3),'#3f5f8f',[0,-.09,.38]])},
   muzzle(){p.push([ball(.25,18,14),r.belly,[0,-.17,.42],[.15,0,0],[1.05,.86,1.05]]);for(const s of[-1,1])p.push([ball(.04,8,6),r.dark,[s*.1,-.1,.655]])}};
  nz[r.nose]();
  if(r.nose!=='none'&&r.nose!=='beak')p.push([tor(.075,.014,5,12,PI),r.dark,[0,r.nose==='muzzle'?-.24:-.165,r.nose==='snout'?.605:r.nose==='muzzle'?.655:.475],[.25,0,PI]]);
  if(r.spikes)for(let i=0;i<30;i++){const a=i*2.4,q=.25+i/30*1.25;p.push([cone(.08,.3,5),i%3?r.spikes:'#a88468',[Math.sin(q)*Math.cos(a)*.46,Math.sin(q)*Math.sin(a)*.44,-Math.cos(q)*.42-.04],[-PI/2-Math.sin(a)*q*.8,0,-Math.cos(a)*q*.8]])}
  return merge(p,.26)}

const cache=new Map(),blob={};
export function makeKart(ri){mats();const r=RACERS[ri];if(!cache.has(ri))cache.set(ri,{w:wheel(r.trim),c:chassis(r),t:torso(r),h:head(r),s:steering()});const c=cache.get(ri);
  const root=new T.Group(),body=new T.Group(),mk=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o};
  root.rotation.order='YXZ';body.rotation.order='YXZ';const lean=new T.Group();lean.add(mk(c.c,paint));const drv=new T.Group();drv.add(mk(c.t,soft));const hd=mk(c.h,soft);hd.position.set(0,1.62,-.14);drv.add(hd);lean.add(drv);
  const sw=mk(c.s,paint);sw.position.set(0,1.0,.4);sw.rotation.x=-.75;lean.add(sw);body.add(lean);
  const wh=[];for(const[x,z]of[[.78,.84],[-.78,.84],[.82,-.72],[-.82,-.72]]){const w=new T.Group(),m=mk(c.w,paint);w.rotation.order='YXZ';const k=z<0?1.12:.98;m.scale.set(1.12,k,k);w.position.set(x,.46*k,z);w.add(m);body.add(w);wh.push(w)}
  root.add(body);
  const bub=new T.Mesh(blob.g||(blob.g=ball(1.95,28,20)),glass);bub.position.y=.95;bub.visible=false;root.add(bub);
  const fl=[];for(const s of[-1,1]){const f=new T.Mesh(blob.f||(blob.f=(()=>{const g=new T.ConeGeometry(.12,1.25,12,1,true);g.translate(0,.62,0);g.rotateX(-PI/2);return g})()),blob.m||(blob.m=new T.MeshBasicMaterial({color:new T.Color(2.6,.75,.12),transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})));f.position.set(s*.26,.84,-1.5);f.visible=false;lean.add(f);fl.push(f)}
  root.scale.setScalar(1.18);return{root,body,lean,head:hd,drv,wheels:wh,sw,bub,flames:fl,spin:0,ri}}
