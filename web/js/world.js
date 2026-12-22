import * as T from '../vendor/three.module.min.js';
import {clamp,lerp,smooth,rng,fbm,noise,merge,rbox,ball,cyl,cone,tor,caps,canvasTex} from './util.js';
import {HW,WALL,RAMP_N,RAMP_H} from './track.js';
const PI=Math.PI;
export const THEMES={
 cove:{sky:['#1467d2','#57b4f2','#d3f1fb'],sun:[-.55,.62,.45],sunC:'#fff0cf',sunI:3.1,hemi:['#bfe4ff','#8f9a55',1.75],fog:['#bfe6f5',190,900],
  grass:'#6fbf3a',grass2:'#a5d44c',dirt:'#e3c98d',rock:'#c9ab84',road:'#8a8794',edge:'#fff6df',curb:['#ff7a3d','#fff8e8'],wall:['#fff5e1','#2aa7b8','#d9c7a4'],clouds:1,stars:0,env:.55,expo:1.02,bloom:.5},
 canyon:{sky:['#4a3a8c','#f0735a','#ffd48a'],sun:[-.7,.33,-.5],sunC:'#ffd9a8',sunI:3.7,hemi:['#d9c8f0','#a87a72',2.1],fog:['#f3b795',150,820],
  grass:'#e3a565',grass2:'#efc183',dirt:'#d98f5a',rock:'#c4532f',road:'#7d7894',edge:'#ffe9c4',curb:['#1f8f8a','#ffe9c4'],wall:['#8a4b2c','#f2b541','#5e3222'],clouds:.8,stars:0,env:.5,expo:1.0,bloom:.65},
 aurora:{sky:['#070d2e','#1c2f73','#5b6fc0'],sun:[.4,.7,.35],sunC:'#dfe6ff',sunI:2.5,hemi:['#b9c6ff','#8d86b8',2.2],fog:['#3d5299',120,680],
  grass:'#e9eefb',grass2:'#ffffff',dirt:'#cbd5ea',rock:'#8088ad',road:'#6c6f8c',edge:'#cfe6ff',curb:['#e0457f','#f4f7ff'],wall:['#e8f0ff','#7fe0d2','#9fb0dc'],clouds:.15,stars:1,env:.5,expo:1.12,bloom:.9}};

/* ---------- textures drawn at load ---------- */
const speck=(g,w,h,n,cols,a,s0,s1,R)=>{for(let i=0;i<n;i++){g.globalAlpha=a*(.4+R()*.6);g.fillStyle=cols[R()*cols.length|0];const s=s0+R()*(s1-s0);g.beginPath();g.arc(R()*w,R()*h,s,0,7);g.fill()}g.globalAlpha=1};
function roadTex(th){return canvasTex(512,512,(g,w,h)=>{const R=rng(4);g.fillStyle=th.road;g.fillRect(0,0,w,h);
  speck(g,w,h,5200,['#fff','#000','#c9b9a8'],.13,.5,1.7,R);speck(g,w,h,26,['#000','#fff'],.035,20,60,R);
  // worn racing lines
  for(const x of[.3,.7]){const q=g.createLinearGradient((x-.13)*w,0,(x+.13)*w,0);q.addColorStop(0,'#0000');q.addColorStop(.5,'#0000002c');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(0,0,w,h)}
  g.fillStyle=th.edge;g.globalAlpha=.92;g.fillRect(12,0,11,h);g.fillRect(w-23,0,11,h);
  g.globalAlpha=.8;g.beginPath();g.roundRect(w/2-6,h*.14,12,h*.36,6);g.fill();g.globalAlpha=1;
  g.strokeStyle='#0002';g.lineWidth=1.5;for(let i=0;i<9;i++){let x=R()*w,y=R()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++)g.lineTo(x+=R()*30-15,y+=R()*26-6);g.stroke()}})}
function groundTex(theme){return canvasTex(512,512,(g,w,h)=>{const R=rng(9);g.fillStyle='#dcdcdc';g.fillRect(0,0,w,h);
  speck(g,w,h,110,['#fff','#8a8a8a'],.26,12,60,R);
  if(theme==='cove'){for(let i=0;i<9000;i++){const x=R()*w,y=R()*h;g.strokeStyle=['#fff','#9a9a9a','#777','#f3f3d8'][R()*4|0];g.globalAlpha=.5;g.lineWidth=1.2+R();g.beginPath();g.moveTo(x,y);g.lineTo(x+R()*7-3.5,y-3-R()*8);g.stroke()}g.globalAlpha=1}
  else speck(g,w,h,5200,['#fff','#999','#777'],.22,.5,theme==='canyon'?2.6:1.6,R);
  if(theme==='canyon'){g.strokeStyle='#8885';for(let y=0;y<h;y+=16){g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x/w*PI*4+y*.2)*4);g.stroke()}}})}
const chevTex=()=>canvasTex(128,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#ffcf3a');q.addColorStop(1,'#ff5f6d');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fffbe6';for(const o of[0,64]){g.beginPath();g.moveTo(10,o+50);g.lineTo(64,o+8);g.lineTo(118,o+50);g.lineTo(118,o+64);g.lineTo(64,o+26);g.lineTo(10,o+64);g.fill()}});
const checkTex=()=>canvasTex(256,64,(g,w,h)=>{g.fillStyle='#fffaf0';g.fillRect(0,0,w,h);g.fillStyle='#2a2440';for(let i=0;i<8;i++)for(let j=0;j<2;j++)if((i+j)&1)g.fillRect(i*32,j*32,32,32)});
function boardTex(txt,a,b,ink){return canvasTex(512,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,w,h);
  g.fillStyle='#ffffff22';for(let i=-2;i<14;i++){g.beginPath();g.moveTo(i*50,h);g.lineTo(i*50+24,h);g.lineTo(i*50+74,0);g.lineTo(i*50+50,0);g.fill()}
  g.font='76px Lilita,Lilita One,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;g.fillText(txt,w/2,h/2+5,w-40)},{repeat:false})}
function cloudTex(seed){return canvasTex(512,256,(g,w,h)=>{const R=rng(seed),B=[];for(let i=0;i<34;i++){const u=R(),x=w*(.14+u*.72),k=Math.sin(u*PI);B.push([x,h*.72-R()*k*h*.42,18+k*44*(.5+R()*.6)])}
  for(const[x,y,r]of B){const q=g.createRadialGradient(x-r*.25,y-r*.4,r*.1,x,y,r);q.addColorStop(0,'#fff');q.addColorStop(.62,'#ffffffee');q.addColorStop(1,'#fff0');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  g.globalCompositeOperation='source-atop';const s=g.createLinearGradient(0,h*.25,0,h*.92);s.addColorStop(0,'#fff0');s.addColorStop(1,'#7f9fd0aa');g.fillStyle=s;g.fillRect(0,0,w,h)},{repeat:false})}

/* ---------- sky ---------- */
export function makeSky(th){return new T.Mesh(new T.SphereGeometry(1500,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{a:{value:new T.Color(th.sky[0])},b:{value:new T.Color(th.sky[1])},c:{value:new T.Color(th.sky[2])},s:{value:new T.Vector3(...th.sun).normalize()},sc:{value:new T.Color(th.sunC)},st:{value:th.stars},t:{value:0}},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 a,b,c,s,sc;uniform float st,t;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 e=normalize(d);float y=max(e.y,0.);vec3 k=mix(c,b,smoothstep(0.,.22,y));k=mix(k,a,smoothstep(.16,.8,y));
   float q=max(dot(e,s),0.);
   if(st<.5){k+=sc*(pow(q,6.)*.16+pow(q,60.)*.4+smoothstep(.9988,.9993,q)*5.);}
   else{vec2 g=e.xz/(e.y+.35)*70.;float r=h(floor(g));vec2 f=fract(g)-.5;k+=step(.965,r)*smoothstep(.18,.0,length(f))*(.7+.5*sin(t*2.+r*90.))*smoothstep(.05,.3,y);
    k+=sc*(smoothstep(.9975,.998,q)*1.5+pow(q,90.)*.4);
    float an=atan(e.x,e.z);for(int i=0;i<2;i++){float fi=float(i),w=n(vec2(an*2.2+fi*5.,t*.05+fi))*.34+.17+fi*.16;float o=e.y-w;
     float v=smoothstep(0.,.025,o)*exp(-max(o,0.)*7.)*(.45+.55*n(vec2(an*24.+fi*9.,t*.25)));k+=mix(vec3(.08,1.,.62),vec3(.55,.25,1.),clamp(o*3.6,0.,1.))*v*(.75-fi*.25);}}
   gl_FragColor=vec4(k,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}))}

/* gentle wind for anything leafy */
const wind={value:0};
function leafy(mat,amt){mat.onBeforeCompile=s=>{s.uniforms.uW=wind;s.vertexShader='uniform float uW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  float ph=instanceMatrix[3][0]*.31+instanceMatrix[3][2]*.27;
  #else
  float ph=0.;
  #endif
  float sw=position.y*position.y*${amt.toFixed(4)};transformed.x+=sin(uW*1.7+ph)*sw;transformed.z+=cos(uW*1.3+ph)*sw*.6;`)};mat.customProgramCacheKey=()=>'leaf'+amt;return mat}

/* ---------- scenery models: [lit geometry, glowing geometry?] ---------- */
function bumpy(r,seed,amt=.2,d=2){const g=new T.IcosahedronGeometry(r,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+(fbm(x*1.3/r+seed+9,z*1.3/r+y*1.1/r+seed+9,3)-.45)*amt*2;p.setXYZ(i,x*k,y*k,z*k)}
  g.computeVertexNormals();const n=g.attributes.normal,v=new T.Vector3();for(let i=0;i<p.count;i++){v.set(n.getX(i),n.getY(i),n.getZ(i)).lerp(new T.Vector3(p.getX(i),p.getY(i),p.getZ(i)).normalize(),.65).normalize();n.setXYZ(i,v.x,v.y,v.z)}return g}
const M={
 lemon(){const p=[[cyl(.16,.3,2.2,7),'#8a5f3f',[0,1.1,0]],[bumpy(1.45,1,.26),'#3f9a35',[0,3.1,0]],[bumpy(1.05,2,.26),'#55b13c',[.95,2.7,.3]],[bumpy(1.05,3,.26),'#379031',[-.85,2.8,-.35]],[bumpy(.95,4,.26),'#6cc646',[.1,4.0,.1]]];const R=rng(3);
  for(let i=0;i<12;i++){const a=R()*6.3,h=R()*2-.7;p.push([new T.OctahedronGeometry(.19,1),'#ffdc2e',[Math.cos(a)*(1.62-h*.12),3+h*.8,Math.sin(a)*(1.62-h*.12)],[0,0,0],[1,1.25,1]])}return[merge(p,.42)]},
 cypress(){return[merge([[cyl(.14,.2,1,6),'#7b573a',[0,.5,0]],[bumpy(1,6,.16),'#2c7a3e',[0,3.9,0],[0,0,0],[.85,3.4,.85]],[bumpy(1,8,.16),'#3a8f45',[.1,3,.15],[0,0,0],[.95,2.3,.9]]],.45)]},
 house(){const wall='#fff3dc',p=[[rbox(6,5,5.4,.18,2),wall,[0,2.5,0]],[rbox(3.6,3.6,4,.15,2),'#ffe0bd',[4,1.8,.4]]];
  // tiled roofs
  p.push([cone(4.9,2,4),'#e06a3b',[0,6,0],[0,PI/4,0],[1,1,.93]],[cone(3.2,1.3,4),'#d95f35',[4,4.2,.4],[0,PI/4,0],[.95,1,1]]);
  for(const s of[1,-1]){for(const x of[-1.8,0,1.8]){p.push([rbox(.95,1.3,.16,.06,1),'#55738f',[x,3.5,s*2.72]]);for(const e of[-1,1])p.push([rbox(.42,1.4,.14,.05,1),'#2aa7b8',[x+e*.7,3.5,s*2.8]]);p.push([rbox(1.3,.22,.4,.06,1),'#c65a3a',[x,2.72,s*2.9]],[bumpy(.3,x+4,.3,1),'#f2578f',[x-.25,2.95,s*2.95]],[bumpy(.26,x+7,.3,1),'#ff9ac0',[x+.25,2.93,s*2.95]])}
   p.push([rbox(1.1,2,.16,.1,1),'#2f7f9a',[0,1,s*2.74]],[rbox(1.9,.14,1.1,.05,1),'#ffcf4a',[0,2.25,s*3.15],[s*.25,0,0]])}
  for(const z of[-1.3,1.3]){p.push([rbox(.16,1.3,.95,.06,1),'#55738f',[-3.0,3.5,z]]);for(const e of[-1,1])p.push([rbox(.14,1.4,.42,.05,1),'#2aa7b8',[-3.05,3.5,z+e*.7]])}p.push([rbox(.16,1.1,.9,.06,1),'#55738f',[5.8,2.1,.4]],[rbox(.12,1.9,1.1,.06,1),'#2f7f9a',[-3.03,.95,0]],[rbox(6.1,.5,5.5,.08,1),'#d9b48e',[0,.3,0]]);p.push([rbox(.7,1.5,.7,.05,1),'#ffe9cd',[-1.6,6.3,.8]]);return[merge(p,.3)]},
 tower(){return[merge([[cyl(2,2.5,13,20),'#fff6e6',[0,6.5,0]],[cyl(2.18,2.28,2.2,20),'#ff7a3d',[0,9.6,0]],[cyl(2.36,2.46,2.2,20),'#ff7a3d',[0,4.2,0]],[cyl(2.7,2.4,.6,20),'#dfe8ea',[0,13.2,0]],[cyl(1.3,1.3,2,12),'#8fd8e8',[0,14.4,0]],[cone(1.9,1.7,16),'#e0503a',[0,16.2,0]],[ball(.3),'#ffd257',[0,17.2,0]]]),merge([[cyl(.8,.8,1.6,10),'#ffe48a',[0,14.4,0]]],0)]},
 rock(c='#c9ab84'){return[merge([[bumpy(1.3,3,.42),c,[0,.5,0],[0,0,0],[1.2,.8,1]],[bumpy(.8,7,.42),c,[1.2,.25,.5]]],.45)]},
 bush(){return[merge([[bumpy(.8,2,.3),'#4aa53a',[0,.45,0]],[bumpy(.6,5,.3),'#62bb42',[.7,.35,.2]],[bumpy(.55,8,.3),'#3f9636',[-.6,.3,.25]],...[0,1,2,3,4,5,6].map(i=>[ball(.12,6,4),i%2?'#ff6fa5':'#fff',[Math.cos(i*1.9)*.75,.75+Math.sin(i*2.3)*.25,Math.sin(i*1.9)*.65]])],.42)]},
 saguaro(){const c='#4d8f5b';return[merge([[caps(.42,3.4,4,9),c,[0,2,0]],[caps(.27,.6,4,8),c,[.75,2,0],[0,0,PI/2]],[caps(.27,1.1,4,8),c,[1.15,2.7,0]],[caps(.25,.5,4,8),c,[-.7,2.7,0],[0,0,PI/2]],[caps(.25,.8,4,8),c,[-1.05,3.2,0]],[ball(.2,7,5),'#ff7fb0',[0,4.15,0]],[ball(.14,7,5),'#ff7fb0',[1.15,3.6,0]]],.4)]},
 scrub(){const p=[],R=rng(5);for(let i=0;i<9;i++){const a=i*.7;p.push([cone(.1,1+R()*.5,4),i%2?'#8c9a55':'#b2a85e',[Math.cos(a)*.3,.5,Math.sin(a)*.3],[Math.sin(a)*.6,0,-Math.cos(a)*.6]])}return[merge(p,.3)]},
 hoodoo(){const c=['#b8472c','#e08a4f','#a63d2a','#eba463','#c4532f','#d9743f'];return[merge(c.map((k,i)=>[bumpy(1,i+2,.2),k,[Math.sin(i*2)*.25,1.1+i*1.75,Math.cos(i*3)*.2],[0,i,0],[2.6-i*.22-(i%2)*.5,1.25,2.5-i*.2-(i%2)*.5]]),.4)]},
 mill(){const p=[];for(const x of[-1,1])for(const z of[-1,1])p.push([cyl(.1,.14,9,5),'#7b4a30',[x*.95,4.5,z*.95],[z*.09,0,-x*.09]]);for(const y of[2,4.4,6.8])p.push([rbox(2.4-y*.12,.14,.14,.02,1),'#8d5636',[0,y,1.2-y*.07]],[rbox(2.4-y*.12,.14,.14,.02,1),'#8d5636',[0,y,-1.2+y*.07]]);p.push([rbox(.9,.7,1.6,.1,1),'#1f8f8a',[0,9.2,0]]);return[merge(p)]},
 cabin(){const p=[[rbox(6,3.4,5,.1,1),'#8b5a48',[0,1.7,0]]];for(let y=.4;y<3.4;y+=.6)p.push([rbox(6.2,.42,5.2,.2,2),y%1.2<.6?'#96624e':'#84533f',[0,y,0]]);
  for(const s of[1,-1])p.push([rbox(7.2,.4,4,.16,2),'#f4f8ff',[0,4.5,s*1.6],[s*.72,0,0]]);p.push([rbox(5.9,1.6,2.2,.1,1),'#7b4c3d',[0,3.9,0]],[rbox(.9,2.4,.9,.08,1),'#7a7f9c',[1.8,5.6,.4]],[rbox(1.1,.3,1.1,.12,2),'#fff',[1.8,6.85,.4]]);
  const w=[];for(const s of[1,-1]){for(const x of[-1.8,1.8])w.push([rbox(1.1,1.1,.1,.05,1),'#ffb347',[x,1.9,s*2.66]]);p.push([rbox(1.1,2,.14,.08,1),'#4d3a5e',[0,1,s*2.64]])}return[merge(p),merge(w,0)]},
 pine(){const p=[[cyl(.18,.28,1.4,6),'#5b4550',[0,.7,0]]];for(let i=0;i<4;i++){const r=1.9-i*.42,y=1.9+i*1.15;p.push([cone(r,1.8,9),i%2?'#2c6f74':'#256069',[0,y,0],[0,i,0]],[cone(r*.8,1.05,9),'#eef5ff',[0,y+.42,0],[0,i,0]])}return[merge(p,.42)]},
 lantern(){return[merge([[cyl(.09,.13,4,7),'#3f3a66',[0,2,0]],[rbox(1.2,.12,.12,.04,1),'#3f3a66',[.45,3.9,0]],[cone(.42,.35,6),'#5a5390',[.95,3.72,0]],[cyl(.3,.38,.25,10),'#f1f6ff',[0,.12,0]]]),merge([[ball(.3,10,8),'#ff9a3c',[.95,3.35,0],[0,0,0],[1,1.15,1]]],0)]},
 crystal(){return[merge([[cone(.5,3,6),'#83c8ff',[0,1.3,0]],[cone(.35,2,6),'#a6b8ff',[.5,.8,.2],[0,0,-.45]],[cone(.35,1.8,6),'#7fe9e0',[-.4,.7,.3],[.3,0,.5]]],.2),merge([[cone(.3,2.2,6),'#3b8bff',[0,1.1,0]]],0)]},
 balloon(a,b){const g=new T.SphereGeometry(4,24,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<0){const k=1-Math.pow(-y/4,2)*.45;p.setXYZ(i,p.getX(i)*k,y*1.3,p.getZ(i)*k)}}g.computeVertexNormals();
  const m=merge([[g,a],[cyl(.75,.6,1,10),'#9b6a3e',[0,-7.6,0]],[tor(.75,.1,6,14),'#7b4f2d',[0,-7.1,0],[PI/2,0,0]],...[0,1,2,3].map(i=>[cyl(.03,.03,2.4,4),'#5e4a3a',[Math.cos(i*PI/2)*.72,-6.1,Math.sin(i*PI/2)*.72]])],.22);
  const c=new T.Color(b),q=m.attributes.position,k=m.attributes.color;for(let i=0;i<q.count;i+=3){let x=0,z=0,y=0;for(let j=0;j<3;j++){x+=q.getX(i+j);z+=q.getZ(i+j);y+=q.getY(i+j)}if(y/3<-5.3)continue;if(Math.floor((Math.atan2(z,x)/PI+1)*6+1e-4)&1)for(let j=0;j<3;j++){const h=1-.22*(.5-.5*m.attributes.normal.getY(i+j));k.setXYZ(i+j,c.r*h,c.g*h,c.b*h)}}return[m]},
 boat(){return[merge([[rbox(1.6,1,4.6,.45,3,(x,y,z)=>[x*(z>0?1-z*.3:1),y,z]),'#ff7a3d',[0,.3,0]],[rbox(1.3,.12,3.4,.05,1),'#ffe6bf',[0,.82,-.2]],[cyl(.06,.08,6,6),'#7b573a',[0,3.6,.2]],[cone(1.9,5,3),'#fffaf0',[0,3.6,-.8],[0,PI/6,0],[.06,1,1]]])]},
 fan(){return merge([[caps(.24,.4,3,8),'#ffffff',[0,.5,0]],[ball(.24,9,7),'#ffd9b8',[0,1.12,0]],[caps(.07,.4,2,5),'#ffffff',[.3,.9,0],[0,0,-.5]],[caps(.07,.4,2,5),'#ffffff',[-.3,.9,0],[0,0,.5]]],.3)},
 tuft(col,col2){const p=[];for(let i=0;i<6;i++){const a=i*1.05;p.push([new T.ConeGeometry(.07,.62,3),i%2?col:col2,[Math.cos(a)*.16,.26,Math.sin(a)*.16],[Math.sin(a)*.42,0,-Math.cos(a)*.42]])}return[merge(p,.1)]}
};

export function buildWorld(scene,track,renderer){
  const id=track.def.theme,th=THEMES[id],G=new T.Group(),R=rng(77),W={group:G,th,anim:[],boxes:[],track};scene.add(G);
  const {n,ds}=track,lit=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({vertexColors:true});glow.color.setScalar(2.1);
  const leaf=leafy(new T.MeshLambertMaterial({vertexColors:true}),.0045),grassM=leafy(new T.MeshLambertMaterial({vertexColors:true}),.22);
  scene.fog=new T.Fog(th.fog[0],th.fog[1],th.fog[2]);renderer.toneMappingExposure=th.expo;
  // light
  const sun=W.sun=new T.DirectionalLight(th.sunC,th.sunI);W.sunDir=new T.Vector3(...th.sun).normalize();sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  const sc=sun.shadow.camera;sc.left=sc.bottom=-42;sc.right=sc.top=42;sc.near=1;sc.far=230;sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;G.add(sun,sun.target,new T.HemisphereLight(...th.hemi));
  const sky=W.sky=makeSky(th);sky.renderOrder=-10;G.add(sky);
  {const s=new T.Scene();s.add(makeSky(th));const fl=new T.Mesh(new T.CircleGeometry(900,24),new T.MeshBasicMaterial({color:new T.Color(th.grass).multiplyScalar(.55)}));fl.rotation.x=-PI/2;fl.position.y=-60;s.add(fl);
   const pm=new T.PMREMGenerator(renderer);const tm=renderer.toneMapping;renderer.toneMapping=T.NoToneMapping;W.env=pm.fromScene(s,.02,1,3000);renderer.toneMapping=tm;scene.environment=W.env.texture;scene.environmentIntensity=th.env;pm.dispose()}

  // terrain
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n;i++){x0=Math.min(x0,track.x[i]);x1=Math.max(x1,track.x[i]);z0=Math.min(z0,track.z[i]);z1=Math.max(z1,track.z[i])}
  const pad=170;x0-=pad;x1+=pad;z0-=pad;z1+=pad;const cx=(x0+x1)/2,cz=(z0+z1)/2,NX=Math.round((x1-x0)/4),NZ=Math.round((z1-z0)/4),sx=(x1-x0)/NX,sz=(z1-z0)/NZ;
  const H=new Float32Array((NX+1)*(NZ+1)),D=new Float32Array(H.length);
  const natural=(x,z,d,ty)=>{const f=fbm(x*.012+40,z*.012+40,4);
    if(id==='cove'){const seaward=smooth(-.05,.75,-(x-cx)/200)*46+smooth(.3,1,(z-cz)/200)*20;const land=ty*.6+f*24-6+smooth(20,70,d)*7;return lerp(land,-9,smooth(74-seaward,128-seaward,d+f*24-12))}
    if(id==='canyon'){const e=fbm(x*.03+9,z*.03+3,3)*22,a=smooth(21,30,d-e*.35),b=smooth(44,54,d-e*.5),c=smooth(76,92,d-e);return ty-1.5+f*5+a*11+b*15+c*(14+f*16)}
    return ty-3+f*9+Math.pow(Math.max(0,d-24),1.12)*.42*(0.4+f*1.3)};
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=x0+i*sx,z=z0+j*sz,q=track.near(x,z),k=j*(NX+1)+i;D[k]=q.d;const ty=track.y[q.i];
    H[k]=lerp(ty-.95,natural(x,z,q.d,ty),smooth(WALL+3.5,WALL+26,q.d))}
  const hAt=W.height=(x,z)=>{const u=clamp((x-x0)/sx,0,NX-.001),v=clamp((z-z0)/sz,0,NZ-.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*(NX+1)+i;return lerp(lerp(H[k],H[k+1],a),lerp(H[k+NX+1],H[k+NX+2],a),b)};
  {const g=new T.PlaneGeometry(x1-x0,z1-z0,NX,NZ);g.rotateX(-PI/2);g.translate(cx,0,cz);const p=g.attributes.position,uv=g.attributes.uv,col=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){p.setY(i,H[i]);uv.setXY(i,p.getX(i)/9,p.getZ(i)/9)}g.computeVertexNormals();const N=g.attributes.normal,A=new T.Color(th.grass),B=new T.Color(th.grass2),K=new T.Color(th.rock),S=new T.Color(th.dirt),c=new T.Color();
   const strata=['#a63f2a','#d9713e','#c04f2f','#efa663','#b5472d','#e58b4c'].map(k=>new T.Color(k));
   for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=H[i],f=fbm(x*.03,z*.03,3);c.copy(A).lerp(B,smooth(.25,.7,f));const st=1-N.getY(i);
     if(id==='canyon'){const q=y*.38+f*1.4,a=Math.floor(q)%6;c.lerp(strata[(a+6)%6],smooth(.09,.26,st))}else c.lerp(K,smooth(id==='cove'?.13:.2,.36,st));
     if(id==='cove')c.lerp(S,smooth(1.6,.1,y));
     c.multiplyScalar(.82+f*.36);c.toArray(col,i*3)}
   g.setAttribute('color',new T.BufferAttribute(col,3));const m=new T.Mesh(g,new T.MeshLambertMaterial({map:W.gtex=groundTex(id),vertexColors:true}));m.receiveShadow=true;G.add(m)}

  // water with a painted shoreline
  if(id==='cove'||id==='aurora'){const lvl=id==='cove'?-1.2:-40;if(id==='cove'){W.water=lvl;const dat=new Uint8Array(NX*NZ+NX+NZ+1);for(let i=0;i<dat.length;i++)dat[i]=clamp((H[i]+9)/12*255,0,255);
    const ht=new T.DataTexture(dat,NX+1,NZ+1,T.RedFormat);ht.magFilter=ht.minFilter=T.LinearFilter;ht.unpackAlignment=1;ht.needsUpdate=true;
    const mat=new T.ShaderMaterial({transparent:true,uniforms:{t:{value:0},h:{value:ht},o:{value:new T.Vector4(x0,z0,x1-x0,z1-z0)},s:{value:W.sunDir},fc:{value:new T.Color(th.fog[0])},sk:{value:new T.Color(th.sky[1])}},
     vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
     fragmentShader:`varying vec3 w;uniform float t;uniform sampler2D h;uniform vec4 o;uniform vec3 s,fc,sk;
     float r(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
     float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+vec2(1,1)),f.x),f.y);}
     void main(){vec2 p=w.xz;float dist=length(cameraPosition-w);vec2 u=(p-o.xy)/o.zw;float b=-9.+12.*texture2D(h,clamp(u,0.,1.)).r;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)b=-9.;
      float dep=-1.2-b;float a=n(p*.22+t*.35),c=n(p*.47-t*.42),e=n(p*.09+t*.1);
      vec3 N=normalize(vec3((a-.5)*.35+(c-.5)*.25,1.,(c-.5)*.35+(e-.5)*.25));vec3 V=normalize(cameraPosition-w);
      float F=.05+.75*pow(1.-max(dot(N,V),0.),4.);vec3 k=mix(vec3(.10,.72,.70),vec3(.01,.22,.52),smoothstep(.2,6.5,dep));
      k+=smoothstep(.62,.8,a*c*1.9)*.10;k=mix(k,sk,F);
      k+=vec3(1.,.93,.75)*pow(max(dot(reflect(-V,N),s),0.),140.)*2.6;
      float fo=smoothstep(1.35,.0,dep+(c-.5)*.9+sin(t*.9+a*6.)*.22);k=mix(k,vec3(1.),fo*.85);
      k=mix(k,fc,smoothstep(190.,900.,dist));gl_FragColor=vec4(k,mix(.86,1.,max(F,smoothstep(0.,3.,dep))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }`});const m=new T.Mesh(new T.PlaneGeometry(3400,3400),mat);m.rotation.x=-PI/2;m.position.set(cx,lvl,cz);G.add(m);W.anim.push(t=>mat.uniforms.t.value=t)}}

  // ribbons that follow the lap: road, verges, kerbs, barriers
  const tmp={},ribbon=(prof,mat,uvLen,{closed=true,from=0,to=n,shadow=true,ground=true,vcol}={})=>{const cnt=to-from+1,m=prof.length,P=[],U=[],I=[],C=[];
    for(let i=0;i<cnt;i++){const q=(from+i)%n;for(let j=0;j<m;j++){const[lat,h,u]=prof[j],tx=track.tx[q],tz=track.tz[q];P.push(track.x[q]-tz*lat,track.y[q]+lat*track.bank[q]+h,track.z[q]+tx*lat);U.push(u,(from+i)*ds/uvLen);if(vcol)C.push(...vcol(q,j))}
     if(i)for(let j=0;j<m-1;j++){const a=(i-1)*m+j,b=a+1,c=i*m+j,d=c+1;I.push(a,b,c,b,d,c)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));if(vcol)g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
    const o=new T.Mesh(g,mat);o.receiveShadow=true;o.castShadow=!!shadow&&!ground;G.add(o);return o};
  const roadLen=Math.round(track.len/14),uvR=track.len/roadLen;
  ribbon([[-HW,0,0],[-HW/2,.0,.25],[0,.0,.5],[HW/2,.0,.75],[HW,0,1]],new T.MeshLambertMaterial({map:roadTex(th)}),uvR);
  const gA=new T.Color(th.grass),gB=new T.Color(th.dirt);
  for(const s of[-1,1]){const v=new T.MeshLambertMaterial({map:W.gtex,vertexColors:true}),a=[s*HW,-.02,s*HW/9],b=[s*(HW+2.2),.02,s*(HW+2.2)/9],c=[s*(WALL+1.6),.02,s*(WALL+1.6)/9],e=[s*(WALL+4.5),-1.6,s*(WALL+4.5)/9];
    const cols=(q,j)=>{const k=s>0?j:3-j,c=(k===0?gB:k===1?gB.clone().lerp(gA,.65):gA).clone().multiplyScalar(.95+.1*noise(q*.3,k*5));return[c.r,c.g,c.b]};
    ribbon(s>0?[a,b,c,e]:[e,c,b,a],v,9,{vcol:cols});
    // kerb
    const kt=canvasTex(16,128,(g,w,h)=>{g.fillStyle=th.curb[0];g.fillRect(0,0,w,h);g.fillStyle=th.curb[1];g.fillRect(0,0,w,h/2)});kt.magFilter=T.LinearFilter;const km=new T.MeshLambertMaterial({map:kt});
    const kp=[[s*(HW-.1),.01,0],[s*(HW+.1),.1,.2],[s*(HW+.75),.13,.7],[s*(HW+.95),0,1]];ribbon(s>0?kp:kp.reverse(),km,track.len/Math.round(track.len/3.2),{});
    // barrier
    const wt=canvasTex(256,128,(g,w,h)=>{/* v along lap = vertical in canvas; u = around profile */g.fillStyle=th.wall[0];g.fillRect(0,0,w,h);g.fillStyle=th.wall[1];g.fillRect(w*.40,0,w*.2,h);g.fillStyle=th.wall[2];g.globalAlpha=.55;g.fillRect(0,0,w,3);g.fillRect(0,h-3,w,3);g.globalAlpha=.25;g.fillRect(0,0,w*.12,h);g.fillRect(w*.88,0,w*.12,h);g.globalAlpha=1;
      if(id==='canyon'){g.strokeStyle='#5e322288';for(let i=0;i<16;i++){g.beginPath();g.moveTo(i*17+4,0);g.lineTo(i*17+4,h);g.stroke()}}});
    const W0=WALL,wp=[[s*W0,-.3,0],[s*(W0+.02),.72,.32],[s*(W0+.1),.86,.40],[s*(W0+.5),.86,.60],[s*(W0+.58),.72,.68],[s*(W0+.6),-.6,1]];ribbon(s>0?wp:wp.reverse(),new T.MeshLambertMaterial({map:wt}),track.len/Math.round(track.len/5),{ground:false})}

  const put=(o,s,lat,dy=0,rot=0)=>{const q=track.at(s,lat);o.position.set(q.x,q.y+dy,q.z);o.rotation.y=q.yaw+rot;G.add(o);return o};
  // start line, boost pads, ramps
  {const m=new T.Mesh(new T.PlaneGeometry(HW*2,3.4),new T.MeshLambertMaterial({map:checkTex(),polygonOffset:true,polygonOffsetFactor:-2}));m.geometry.rotateX(-PI/2);m.receiveShadow=true;put(m,0,0,.035)}
  const cht=chevTex();cht.repeat.set(1,2);const padM=new T.MeshBasicMaterial({map:cht,polygonOffset:true,polygonOffsetFactor:-2});padM.color.setScalar(1.35);
  for(const p of track.pads){const g=new T.PlaneGeometry(4.6,8,1,6);g.rotateX(-PI/2);const m=new T.Mesh(g,padM);const q=track.at(p.s,p.lat),q2=track.at(p.s+4,p.lat),q1=track.at(p.s-4,p.lat);put(m,p.s,p.lat,.06,PI);m.rotation.order='YXZ';m.rotation.x=Math.atan2(q2.y-q1.y,8);m.rotation.z=-Math.atan(track.bank[Math.round(p.s/ds)%n])}
  W.anim.push(t=>cht.offset.y=-t*1.6%1);
  for(const r of track.ramps){const P=[],U=[],I=[],w=4.6;for(let i=0;i<=RAMP_N;i++){const q=(r+i)%n,h=RAMP_H*Math.pow(i/RAMP_N,1.3)+.03;for(const l of[-w,w])for(const top of[0,1]){P.push(track.x[q]-track.tz[q]*l,track.y[q]+l*track.bank[q]+(top?h:-.2),track.z[q]+track.tx[q]*l);U.push((l+w)/(2*w)*2,i/RAMP_N*1.6)}
     if(i){const a=(i-1)*4,b=i*4;I.push(a+1,a+3,b+1,a+3,b+3,b+1, a,a+1,b,a+1,b+1,b, a+3,a+2,b+3,a+2,b+2,b+3)}}
    const e=RAMP_N*4;I.push(e+1,e+3,e,e+3,e+2,e);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
    const rt=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#ffb52e';c.fillRect(0,0,w,h);c.fillStyle='#fff4d0';for(let i=-1;i<3;i++){c.beginPath();c.moveTo(0,i*128+128);c.lineTo(128,i*128+40);c.lineTo(256,i*128+128);c.lineTo(256,i*128+170);c.lineTo(128,i*128+82);c.lineTo(0,i*128+170);c.fill()}c.fillStyle='#e0503a';c.fillRect(0,0,10,h);c.fillRect(w-10,0,10,h)});
    const m=new T.Mesh(g,new T.MeshLambertMaterial({map:rt,side:T.DoubleSide}));m.receiveShadow=m.castShadow=true;G.add(m)}

  // start arch and sponsor boards (all invented)
  {const a=new T.Group(),c=id==='aurora'?['#5a5390','#7fe0d2']:id==='canyon'?['#1f8f8a','#f2b541']:['#2aa7b8','#ffd257'];
   const parts=[];for(const s of[-1,1]){parts.push([rbox(1.5,8.4,1.5,.3,3),c[0],[s*(WALL+1.6),4.2,0]],[rbox(2.1,1,2.1,.3,3),c[1],[s*(WALL+1.6),.4,0]],[ball(1,16,12),c[1],[s*(WALL+1.6),9.1,0]]);for(let k=0;k<4;k++)parts.push([rbox(.22,1.7,.75,.1,2),['#ff5f6d','#fff','#ffcf3a','#38c6b4'][k],[s*(WALL+1.6)+Math.cos(k*PI/2+.4)*1.25,11.4+Math.sin(k*PI/2+.4)*1.25,0],[0,0,k*PI/2+.4]])}
   parts.push([rbox(WALL*2+4.4,2.5,1.1,.35,3),c[0],[0,8,0]]);const m=new T.Mesh(merge(parts,.25),lit);m.castShadow=true;a.add(m);
   const bt=boardTex('PINWHEEL GP','#ff5f6d','#ff9a3c','#fffaf0');for(const s of[-1,1]){const b=new T.Mesh(new T.PlaneGeometry(9.6,2.1),new T.MeshBasicMaterial({map:bt}));b.position.set(0,8,s*.58);if(s<0)b.rotation.y=PI;a.add(b)}put(a,2,0)}
  const ads=[['FIZZ POP','#ff4f8b','#ff9a3c','#fff'],['ZIPPY TYRES','#2a2f6b','#3f7ad8','#ffe27a'],['KITE & CO','#19a59a','#7fd36b','#fff'],['JAM JAR','#8b3fb5','#e0457f','#fff']];
  {const fr=merge([[rbox(8.6,2.5,.3,.1,2),'#fff5e1',[0,2.6,0]],[cyl(.12,.12,2.8,6),'#6b6f86',[-3,.9,-.1]],[cyl(.12,.12,2.8,6),'#6b6f86',[3,.9,-.1]]]);
   for(let i=0;i<12;i++){const s=track.len*(i+.5)/12,k=track.at(s).k,side=k>0?-1:1,g=new T.Group(),m=new T.Mesh(fr,lit),b=new T.Mesh(new T.PlaneGeometry(8.2,2.05),new T.MeshLambertMaterial({map:boardTex(...ads[i%4])}));const b2=new T.Mesh(b.geometry,b.material);b2.position.set(0,2.6,-.17);b2.rotation.y=PI;m.castShadow=true;b.position.set(0,2.6,.17);g.add(m,b,b2);put(g,s,side*(WALL+2.6),-.1,side>0?PI/2+PI+.35:PI/2-.35)}}

  // scatter scenery
  const inst=(models,spots,mat,{cast=true,glowS}={})=>{if(!spots.length)return;
    // split by area so whatever is off screen (or outside the shadow) costs nothing
    const cells=new Map();for(const s of spots){const k=Math.floor(s[0]/90)+','+Math.floor(s[2]/90);(cells.get(k)||cells.set(k,[]).get(k)).push(s)}if(cells.size>1){for(const c of cells.values())inst(models,c,mat,{cast});return}
    const[g,gl]=models;const o=new T.Object3D();for(const[geo,ma]of[[g,mat],[gl,glow]]){if(!geo)continue;const m=new T.InstancedMesh(geo,ma,spots.length);spots.forEach((s,i)=>{o.position.set(s[0],s[1],s[2]);o.rotation.set(0,s[3]||0,0);o.scale.setScalar(s[4]||1);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=cast&&ma!==glow;m.receiveShadow=cast;m.computeBoundingSphere();G.add(m)}};
  const used=[],free=(x,z,r)=>{for(const u of used)if((u[0]-x)**2+(u[1]-z)**2<(u[2]+r)**2)return false;return true};
  const scatter=(count,dmin,dmax,r,{ymin=-1e9,ymax=1e9,s0=.85,s1=1.3,sink=.1,slope=9}={})=>{const out=[];for(let i=0;i<count*9&&out.length<count;i++){const q=R()*n|0,sd=R()<.5?-1:1,d=WALL+dmin+Math.pow(R(),1.6)*(dmax-dmin),x=track.x[q]-track.tz[q]*d*sd,z=track.z[q]+track.tx[q]*d*sd;
     if(track.near(x,z).d<WALL+dmin-.6)continue;const y=hAt(x,z);if(y<ymin||y>ymax||!free(x,z,r))continue;if(Math.abs(hAt(x+2,z)-y)+Math.abs(hAt(x,z+2)-y)>slope)continue;used.push([x,z,r]);out.push([x,y-sink,z,R()*6.3,s0+R()*(s1-s0)])}return out};
  const face=a=>a.map(s=>{const q=track.near(s[0],s[2]).i;s[3]=Math.atan2(track.x[q]-s[0],track.z[q]-s[2]);return s});
  if(id==='cove'){
    inst(M.house(),face(scatter(46,6.5,34,5.6,{ymin:1,s0:.95,s1:1.35,sink:.5,slope:2.6})),lit);inst(M.tower(),scatter(2,16,40,6,{ymin:.6,slope:3,s0:1.3,s1:1.5,sink:.6}),lit);
    inst(M.lemon(),scatter(230,5,44,2.3,{ymin:.8,slope:3}),leaf);inst(M.cypress(),scatter(150,4.6,40,1.4,{ymin:.8,s0:.9,s1:1.5}),leaf);inst(M.rock(th.rock),scatter(60,5,90,1.6,{ymin:-3,s0:.6,s1:2.6,sink:.3}),lit);inst(M.bush(),scatter(300,3.4,26,.9,{ymin:.6}),lit);
    const b=[];for(let i=0;i<14;i++){const a=2.2+R()*2.4,d=250+R()*120;b.push([cx+Math.cos(a)*d*.95,-1.3,cz+Math.sin(a)*d,R()*6,1.5+R()])}inst(M.boat(),b.filter(s=>hAt(s[0],s[2])<-4||Math.abs(s[0]-cx)>(x1-x0)/2),lit,{cast:false});
  }else if(id==='canyon'){
    inst(M.hoodoo(),scatter(34,6,50,3.4,{s0:.8,s1:1.7,sink:1}),lit);inst(M.saguaro(),scatter(110,4.5,50,1.4,{slope:3}),lit);inst(M.scrub(),scatter(260,3.4,44,.5,{s0:.7,s1:1.5}),lit);inst(M.rock('#c4532f'),scatter(110,4.4,60,1.6,{s0:.5,s1:2.4,sink:.3}),lit);
    const ms=face(scatter(7,6,16,3,{slope:3,s0:1.1,s1:1.4}));inst(M.mill(),ms,lit);const bl=merge([...Array(9)].map((_,i)=>[rbox(.42,1.9,.06,.02,1),i%3?'#ffe9c4':'#f2b541',[Math.sin(i*.698)*1.5,Math.cos(i*.698)*1.5,0],[0,.4,-i*.698]]).concat([[ball(.3),'#b8472c']]));
    for(const s of ms){const b=new T.Mesh(bl,lit);b.scale.setScalar(s[4]);b.position.set(s[0]+Math.sin(s[3])*s[4]*1.1,s[1]+9.2*s[4],s[2]+Math.cos(s[3])*s[4]*1.1);b.rotation.order='YXZ';b.rotation.y=s[3];b.castShadow=true;G.add(b);W.anim.push(t=>b.rotation.z=-t*1.3-s[0])}
    // natural stone arches over the course
    for(const f of[.24,.68]){const p=[],cs=['#b8472c','#e08a4f','#c4532f','#eba463'];for(let i=0;i<=16;i++){const a=PI*i/16;p.push([bumpy(1,i+3,.22),cs[i%4],[Math.cos(a)*(WALL+5),Math.sin(a)*14.5-1,0],[0,0,a],[4.1-Math.sin(a)*1.2,3,3.8-Math.sin(a)]])}const m=new T.Mesh(merge(p,.4),lit);m.castShadow=m.receiveShadow=true;put(m,f*track.len,0)}
  }else{
    inst(M.cabin(),face(scatter(24,8,34,5.5,{sink:.5,slope:3.2,s1:1.25})),lit);inst(M.pine(),scatter(330,4.6,95,1.9,{s0:.8,s1:1.9,sink:.3}),leaf);inst(M.crystal(),scatter(46,4,34,1.4,{s0:.8,s1:2.1,sink:.3}),lit);inst(M.rock('#8d99c8'),scatter(50,5,80,1.6,{s0:.6,s1:2.6,sink:.3}),lit);
  }
  // lanterns light the night course
  if(id==='aurora'){const a=[];for(let s=10;s<track.len;s+=26){const sd=(s/26|0)&1?1:-1,q=track.at(s,sd*(WALL+1.4));a.push([q.x,q.y,q.z,Math.atan2(-(-q.tz*sd)*0+q.tx*0+q.tz*sd,q.tx*-sd)-PI/2+(0),1])}
    for(const v of a){const q=track.near(v[0],v[2]).i;v[3]=Math.atan2(-(track.z[q]-v[2]),track.x[q]-v[0])}inst(M.lantern(),a,lit)}
  // grass tufts / snow twigs close to the road
  if(id!=='canyon'){const a=[];for(let i=0;i<(id==='cove'?2600:700);i++){const q=track.at(R()*track.len,(R()<.5?-1:1)*(R()<.62?HW+1.5+R()*2.6:WALL+1+R()*2));a.push([q.x,q.y,q.z,R()*6,.7+R()*.8])}inst(id==='cove'?M.tuft('#5fae35','#a6d84f'):M.tuft('#dfe9fb','#8fb0d8'),a,grassM,{cast:false})}
  // cheering crowd by the start
  {const g=M.fan(),cn=170,m=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),cn),o=new T.Object3D(),cols=['#ff5f6d','#ffcf3a','#38c6b4','#7a6cf0','#ff9a3c','#fff','#5cc0ff'].map(c=>new T.Color(c));
   m.material.onBeforeCompile=s=>{s.uniforms.uW=wind;s.vertexShader='uniform float uW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.y+=abs(sin(uW*5.+instanceMatrix[3][0]*3.1+instanceMatrix[3][2]*1.7))*.35;')};
   const st=[];for(const sd of[-1,1])for(let r=0;r<3;r++)st.push([rbox(1.5,1+r*.8,34,.08,1),r%2?'#e9e2f2':'#d4cbe6',[sd*(WALL+4.6+r*1.5),(r*.8)/2-.4,0]]);const s=new T.Mesh(merge(st,.35),lit);s.castShadow=s.receiveShadow=true;put(s,-24,0);
   for(let i=0;i<cn;i++){const r=i%3,sd=i&1?1:-1,q=track.at(-24,0),z=(R()-.5)*32,l=sd*(WALL+4.6+r*1.5);o.position.set(q.x-q.tz*l+q.tx*z,q.y+.1+r*.8,q.z+q.tx*l+q.tz*z);o.rotation.y=q.yaw+(sd>0?1:-1)*PI/2+PI*0;o.scale.setScalar(1.15);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,cols[R()*7|0])}G.add(m)}
  // pennant strings across the road
  {const fl=[],cs=['#ff5f6d','#ffcf3a','#38c6b4','#fff'];for(let i=-9;i<=9;i++)fl.push([cone(.42,.95,3),cs[(i+9)%4],[i*1.5,-.5+Math.pow(i/9,2)*2.2-1.6,0],[PI,0,0],[1,1,.1]]);for(const s of[-1,1])fl.push([cyl(.13,.17,9,7),'#f4ecdc',[s*(WALL+1.4),-3.4,0]]);const g=merge(fl,.1);for(const f of[.02,.045,.965,.94,.5,.52]){const m=new T.Mesh(g,lit);m.castShadow=true;put(m,f*track.len,0,8.2)}}
  // clouds and balloons
  if(th.clouds>.3){const tx=[1,2,3].map(cloudTex);for(let i=0;i<22;i++){const a=i/22*6.283+R()*.2,d=720+R()*220,m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tx[i%3],transparent:true,depthWrite:false,fog:false,opacity:.95,color:id==='canyon'?'#ffc6a0':'#ffffff'}));const w=210+R()*230;m.scale.set(w,w*.5,1);m.position.set(cx+Math.cos(a)*d,95+R()*230,cz+Math.sin(a)*d);m.lookAt(cx,40,cz);m.renderOrder=-5;G.add(m);W.anim.push(t=>{const b=a+t*.0012;m.position.x=cx+Math.cos(b)*d;m.position.z=cz+Math.sin(b)*d;m.lookAt(cx,40,cz)})}}
  {const cs=id==='aurora'?[['#7a6cf0','#7fe0d2'],['#e0457f','#ffd257']]:[['#ff5f6d','#fff4d8'],['#2aa7b8','#ffd257'],['#ff9a3c','#7a4fd0'],['#46b36a','#fff4d8']];cs.forEach((c,i)=>{const m=new T.Mesh(M.balloon(...c)[0],lit),a=i*1.7+.6,d=95+i*32,y=62+i*13;m.scale.setScalar(1.9);G.add(m);W.anim.push(t=>m.position.set(cx+Math.cos(a+t*.004)*d,y+Math.sin(t*.4+i)*2.4,cz+Math.sin(a+t*.004)*d))})}

  // pinwheel pickups
  {const bl=[];const pc=['#ff4f6d','#ffc92e','#2cc9b5','#7a62f2'];for(let k=0;k<4;k++){const g=new T.BufferGeometry(),z=.16;g.setAttribute('position',new T.Float32BufferAttribute([0,0,.05, 1.02,.12,z*1.6, .12,1.02,0, 0,0,.05, .12,1.02,0, .72,.72,-.1, 0,0,-.02,.12,1.02,-.05,1.02,.12,z*1.6-.05],3));g.computeVertexNormals();bl.push([g,pc[k],[0,0,0],[0,0,k*PI/2]])}
   bl.push([ball(.2,12,10),'#fffaf0',[0,0,.1]]);const bg=merge(bl,.1),pm=new T.MeshStandardMaterial({vertexColors:true,roughness:.25,side:T.DoubleSide,emissive:'#ffffff',emissiveIntensity:.0}),halo=new T.MeshBasicMaterial({color:id==='aurora'?'#7fe0ff':'#fff6c8',transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),hg=tor(1.25,.07,6,28);
   for(const f of track.def.boxes)for(let i=0;i<5;i++){const q=track.at(f*track.len,(i-2)*3),o=new T.Group(),m=new T.Mesh(bg,pm),h=new T.Mesh(hg,halo);m.castShadow=true;o.add(m,h);o.position.set(q.x,q.y+1.45,q.z);o.rotation.y=q.yaw+PI;G.add(o);const b={x:q.x,y:q.y,z:q.z,s:f*track.len,off:0,o};W.boxes.push(b);W.anim.push(t=>{m.rotation.z=-t*3-i;o.position.y=b.y+1.45+Math.sin(t*2.2+i)*.14;const on=b.off<=0;const k=o.scale.x+((on?1:.001)-o.scale.x)*.2;o.scale.setScalar(k);o.visible=k>.02})}}
  // snowfall follows the camera
  if(id==='aurora'){const c=1100,p=new Float32Array(c*3);for(let i=0;i<c*3;i++)p[i]=R()*60;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},c:{value:new T.Vector3()}},
    vertexShader:'uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=t*4.5;p.x+=sin(t*.7+position.z)*1.4;p=mod(p-c,60.)-30.+c;vec4 v=viewMatrix*vec4(p,1.);a=smoothstep(30.,14.,-v.z)*smoothstep(1.,4.,-v.z);gl_PointSize=min(130./-v.z,14.);gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.),smoothstep(.5,.1,d)*a*.8);}'});const s=new T.Points(g,m);s.frustumCulled=false;G.add(s);W.anim.push((t,cam)=>{m.uniforms.t.value=t;m.uniforms.c.value.copy(cam.position)})}

  G.traverse(o=>{if(o.isMesh&&!W.dyn){o.updateMatrix()}});
  W.update=(t,cam,focus)=>{wind.value=t;sky.position.copy(cam.position);sky.material.uniforms.t.value=t;for(const f of W.anim)f(t,cam);
    const sn=84/2048,q=focus;sun.target.position.set(Math.round(q.x/sn)*sn,Math.round(q.y/sn)*sn,Math.round(q.z/sn)*sn);sun.position.copy(sun.target.position).addScaledVector(W.sunDir,110)};
  W.dispose=()=>{scene.remove(G);G.traverse(o=>{o.geometry?.dispose();for(const m of[].concat(o.material||[])){m.map?.dispose();m.dispose()}});sun.shadow.map?.dispose();W.env.dispose()};
  return W}
