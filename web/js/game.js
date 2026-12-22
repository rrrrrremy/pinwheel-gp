import {clamp,lerp,damp,wrapPi} from './util.js';
import {HW,WALL} from './track.js';
import {RACERS} from './models.js';
/* Race rules and physics. No drawing in here: the view listens through `on`.
   Each phone is the authority on its own kart; the host is also the authority on the
   computer drivers. A hit is always decided by whoever owns the kart being hit. */
export const ITEMS={
 fizz:{name:'Fizz Pop',tip:'Speed burst'},fizz3:{name:'Six-pack',tip:'Three speed bursts',uses:3},paint:{name:'Paint Balloon',tip:'Bounces straight ahead'},
 kite:{name:'Hawk Kite',tip:'Chases the kart in front'},jam:{name:'Jam Jar',tip:'Sticky trap behind you'},bubble:{name:'Bubble',tip:'Blocks one hit'},gust:{name:'Gust Horn',tip:'Knocks back everyone near you'}};
const ODDS=[ // by how far down the order you are, 0 = leader
 {jam:5,bubble:3,paint:2},{paint:4,jam:3,bubble:2,fizz:2,kite:1},{paint:3,kite:3,fizz:3,gust:2,bubble:1},{fizz3:4,kite:3,fizz:2,gust:2}];
export const CHARGE=[.75,1.65,2.8],BOOST=[.75,1.35,2.1];
const MAX=27.5,G=30;
let pid=1;
export class Kart{
  constructor(i,racer,owner,name){Object.assign(this,{i,racer,owner,name,ai:!owner,x:0,y:0,z:0,yaw:0,v:0,vy:0,air:0,ground:true,px:0,pz:0,steer:0,drift:0,charge:0,boost:0,spin:0,shield:0,item:null,uses:0,roul:0,s:0,lat:0,hint:-1,dist:0,fin:0,safe:0,slip:0,trick:0,best:0,lapT:0,lastLap:0,rank:i+1,wrong:0,off:false,
    lane:(i%3-1)*2.2,skill:.945+((i*37)%8)*.008,itemT:0,inp:{steer:0,brake:false,drift:false,item:false},net:null,aiDrift:0,stuck:0});
    const r=RACERS[racer];this.top=MAX*(1+(r.sp-3)*.014);this.acc=14+(r.ac-3)*1.8;this.turn=1.12+(r.ha-3)*.055}
  get level(){return this.charge>CHARGE[2]?3:this.charge>CHARGE[1]?2:this.charge>CHARGE[0]?1:0}
}
export class Game{
  constructor(track,{grid,laps,boxes,me,isHost,emit,on}){Object.assign(this,{track,laps,boxes,me,isHost,emit,on:on||(()=>{}),shots:[],t:-4,over:false,q:{},tid:0});
    this.karts=grid.map((g,i)=>new Kart(i,g.r,g.o,g.n));this.alive=()=>true;
    for(const k of this.karts){const row=k.i>>1,s=-7-row*5.2-(k.i&1)*2.4,lat=(k.i&1)?3.1:-3.1,q=track.at(s,lat);k.x=q.x;k.y=q.y;k.z=q.z;k.yaw=q.yaw;k.dist=s;k.s=(s+track.len)%track.len;k.lat=lat}
    this.mine=this.karts.find(k=>k.owner===me);this.order=[...this.karts]}
  owns(k){return k.owner===this.me||((!k.owner||!this.alive(k.owner))&&this.isHost())}
  send(type,...a){this.emit?.(type,a);this.handle(type,a)}
  /* every race event, local or remote, passes through here */
  handle(type,a){
    if(type==='shot'){const[id,kind,o,x,y,z,yaw,tgt]=a;if(this.shots.some(s=>s.id===id)||!this.karts[o])return;const p=this.track.project(x,z,-1);this.shots.push({id,kind,o,x,y,z,yaw,tgt,s:p.s,lat:p.lat,hint:p.i,t:0,life:kind==='jam'?45:kind==='kite'?7:5,b:0});this.on('shot',kind,this.karts[o])}
    if(type==='hit'){const[i,id,how]=a,k=this.karts[i];if(!k)return;const j=this.shots.findIndex(s=>s.id===id);if(j>=0){this.on('pop',this.shots[j]);this.shots.splice(j,1)}
      if(how==='block'){k.shield=0;this.on('block',k)}else{k.spin=how==='gust'?.8:1.15;k.boost=0;k.drift=0;k.charge=0;this.on('hit',k,how)}}
    if(type==='box'){const b=this.boxes[a[0]];if(b){b.off=5;this.on('box',b,this.karts[a[1]])}}
    if(type==='gust'){const o=this.karts[a[0]];if(!o)return;this.on('gust',o);for(const k of this.karts)if(k!==o&&this.owns(k)&&Math.hypot(k.x-o.x,k.z-o.z)<15)this.strike(k,0,'gust')}
    if(type==='fin'){const k=this.karts[a[0]];if(k&&!k.fin){k.fin=a[1];this.on('fin',k)}}
  }
  strike(k,id,how){if(k.spin>0||k.safe>0||k.fin)return false;k.safe=2.6;this.send('hit',k.i,id,k.shield>0?'block':how);return true}
  boostKart(k,t){if(k.boost<.05)this.on('boost',k,t);k.boost=Math.max(k.boost,t);k.v=Math.max(k.v,k.top*1.12)}
  giveItem(k){const n=this.karts.length,r=clamp((k.rank-1)/Math.max(1,n-1),0,1),o=ODDS[Math.min(3,r===0?0:Math.ceil(r*3))];let s=0;for(const v in o)s+=o[v];let q=Math.random()*s;for(const v in o)if((q-=o[v])<=0){k.item=v;break}k.item=k.item||'fizz';k.uses=ITEMS[k.item].uses||1;k.itemT=1.2+Math.random()*4}
  use(k){if(!k.item||k.roul>0||k.spin>0)return;const it=k.item;if(--k.uses<=0)k.item=null;const f=[Math.sin(k.yaw),Math.cos(k.yaw)],id=`${this.me}:${pid++}`;
    if(it==='fizz'||it==='fizz3')this.boostKart(k,1.25);
    else if(it==='bubble'){k.shield=9;this.on('shield',k)}
    else if(it==='gust')this.send('gust',k.i);
    else if(it==='jam')this.send('shot',id,'jam',k.i,...[k.x-f[0]*3,k.y,k.z-f[1]*3,k.yaw].map(v=>+v.toFixed(2)),-1);
    else{const ahead=this.order[k.rank-2];this.send('shot',id,it,k.i,...[k.x+f[0]*2.6,k.y+.7,k.z+f[1]*2.6].map(v=>+v.toFixed(2)),+k.yaw.toFixed(3),it==='kite'&&ahead?ahead.i:-1)}}

  step(dt){this.t+=dt;const go=this.t>=0;
    for(const b of this.boxes)if(b.off>0)b.off-=dt;
    for(const k of this.karts){if(this.owns(k)){k.net=null;if(k.owner!==this.me||k.fin)this.drive(k,dt);this.move(k,dt,go)}else this.follow(k,dt)}
    this.bump();this.fly(dt);this.rank();
  }
  move(k,dt,go){const I=k.inp,T=this.track,q=this.q;
    k.steer=damp(k.steer,clamp(I.steer,-1,1),11,dt);
    for(const f of['spin','safe','shield','boost','slip'])if(k[f]>0)k[f]=Math.max(0,k[f]-dt);
    if(k.roul>0&&(k.roul-=dt)<=0){k.roul=0;this.giveItem(k);if(k===this.mine)this.on('item',k)}
    if(!go){k.v=0;k.rev=!I.brake;if(k===this.mine&&I.item)k.early=this.t;I.item=false;return}
    if(I.item){I.item=false;this.use(k)}
    // speed
    let top=k.top*(k.ai?k.skill*this.rubber(k):1);if(k.off&&!(k.boost>0))top*=.56;if(k.boost>0)top=k.top*1.34;else if(k.slip>1)top*=1.09;if(k.fin)top*=.72;
    if(k.spin>0){k.v=damp(k.v,0,2.6,dt)}
    else if(I.brake&&k.boost<=0){k.v=k.v>0?Math.max(-8,k.v-36*dt):Math.max(-8,k.v-10*dt)}
    else if(k.v<top)k.v=Math.min(top,k.v+k.acc*dt*(k.boost>0?4.2:1.12-.8*Math.max(0,k.v)/top));
    else k.v=damp(k.v,top,k.off?3.2:1.7,dt);
    // drift: hold while turning, release for a boost
    const can=k.v>12&&k.spin<=0;
    if(I.drift&&can&&!k.drift&&k.ground&&Math.abs(k.steer)>.22){k.drift=Math.sign(k.steer);k.charge=0;k.vy=2.6;k.ground=false;k.hop=1;this.on('hop',k)}
    if(k.drift){if(!I.drift||!can){const l=k.level;k.drift=0;k.charge=0;if(l&&can)this.boostKart(k,BOOST[l-1])}
      else if(k.ground){const l=k.level;k.charge+=dt*(.75+.6*Math.max(0,k.steer*k.drift));if(k.level>l)this.on('charge',k,k.level)}}
    if(I.drift&&!k.ground&&!k.hop&&!k.trick&&k.air>.08){k.trick=1;this.on('trick',k)}
    // turning
    const sf=clamp(Math.abs(k.v)/9,0,1)*(1-.16*clamp(k.v/k.top,0,1.3))*(k.v<0?-1:1);
    let rate=k.drift?k.drift*(.98+.62*k.steer*k.drift)*(k.turn/1.12):k.steer*k.turn;if(!k.ground)rate*=.45;if(k.spin>0)rate=0;
    k.yaw=wrapPi(k.yaw-rate*sf*dt);
    // travel
    k.x+=(Math.sin(k.yaw)*k.v+k.px)*dt;k.z+=(Math.cos(k.yaw)*k.v+k.pz)*dt;k.px=damp(k.px,0,5,dt);k.pz=damp(k.pz,0,5,dt);
    T.project(k.x,k.z,k.hint,q);k.hint=q.i;
    const lim=WALL-1.05;if(Math.abs(q.lat)>lim){const sd=Math.sign(q.lat),i=q.i,over=Math.abs(q.lat)-lim,rx=-T.tz[i],rz=T.tx[i];k.x-=rx*sd*over;k.z-=rz*sd*over;q.lat=sd*lim;
      const vout=(Math.sin(k.yaw)*rx+Math.cos(k.yaw)*rz)*sd*k.v;if(vout>.5){k.px-=rx*sd*Math.min(9,vout*.7+1.5);k.pz-=rz*sd*Math.min(9,vout*.7+1.5);k.v*=1-clamp(vout/42,.02,.45);
        const along=Math.atan2(T.tx[i],T.tz[i]),d=wrapPi(along-k.yaw);if(Math.abs(d)<1.6)k.yaw+=d*Math.min(1,.16+vout*.012);if(vout>5)this.on('wall',k,vout)}}
    let ds=q.s-k.s;if(ds>T.len/2)ds-=T.len;if(ds<-T.len/2)ds+=T.len;const old=k.dist;k.dist+=ds;k.s=q.s;k.lat=q.lat;k.off=Math.abs(q.lat)>HW+.6&&k.ground;
    // ground, jumps
    const gp=T.at(q.s,q.lat,q),gy=gp.y;k.gy=gy;k.tyaw=gp.yaw;
    if(k.ground){const rise=(gy-k.y)/dt;if(gy<k.y-.28){k.ground=false;k.air=0;k.vy=clamp(k.lift||0,0,8)+1.4}else{k.lift=lerp(k.lift||0,rise,.35);k.y=gy}}
    if(!k.ground){k.air+=dt;k.vy-=G*dt*(k.hop?1:.62);k.y+=k.vy*dt;if(k.y<=gy){const a=k.air;k.y=gy;k.vy=0;k.ground=true;k.lift=0;if(k.trick){this.boostKart(k,.9)}if(!k.hop&&a>.25)this.on('land',k);k.trick=0;k.hop=0;k.air=0}}else if(k.ground)k.air=0;
    // boost pads
    if(k.ground)for(const p of T.pads){let d=k.s-p.s;if(Math.abs(d)<4.3&&Math.abs(k.lat-p.lat)<2.9){this.boostKart(k,1.05)}}
    // slipstream
    let tow=false;if(k.v>18)for(const o of this.karts)if(o!==k&&o.v>14){const dx=o.x-k.x,dz=o.z-k.z,f=dx*Math.sin(k.yaw)+dz*Math.cos(k.yaw),l=Math.abs(dx*Math.cos(k.yaw)-dz*Math.sin(k.yaw));if(f>2.5&&f<12&&l<1.5){tow=true;break}}
    if(tow)k.slip=Math.min(1.6,k.slip+dt*2);k.tow=tow;
    // pickups
    for(let i=0;i<this.boxes.length;i++){const b=this.boxes[i];if(b.off<=0&&(b.x-k.x)**2+(b.z-k.z)**2<3.4&&Math.abs(b.y-k.y)<2.6){this.send('box',i,k.i);if(!k.item&&!k.roul&&!k.fin)k.roul=1.1}}
    // laps
    const L=T.len;if(k.dist>=0&&Math.floor(k.dist/L)>Math.floor(old/L)&&!k.fin){const lap=Math.floor(k.dist/L);if(lap>(k.lapMax||0)){k.lapMax=lap;const lt=this.t-(k.lapT||0);k.lapT=this.t;k.best=k.best?Math.min(k.best,lt):lt;if(lap>=this.laps)this.send('fin',k.i,+this.t.toFixed(3));else this.on('lap',k,lap+1)}}
    const face=Math.cos(k.yaw-gp.yaw);k.wrong=face<-.35&&k.v>4?k.wrong+dt:0;
  }
  rubber(k){let b=-1e9;for(const o of this.karts)if(o.owner&&!o.fin)b=Math.max(b,o.dist);if(b<-1e8)return 1;return 1+clamp((b-k.dist)/900,-.075,.075)}
  drive(k,dt){const T=this.track,I=k.inp,o=this.q2||(this.q2={});
    const la=8+Math.max(0,k.v)*.52,kk=T.at(k.s+la*1.6,0,o).k;let lane=clamp(kk*230,-4.6,4.6)+k.lane*(1-Math.min(1,Math.abs(kk)*50));
    for(const s of this.shots)if(s.kind==='jam'){let d=s.s-k.s;if(d<0)d+=T.len;if(d<20&&Math.abs(s.lat-k.lat)<2.2)lane+=s.lat>k.lat?-3.5:3.5}
    for(const p of this.karts)if(p!==k){let d=p.dist-k.dist;d=((d%T.len)+T.len)%T.len;if(d<9&&d>1&&Math.abs(p.lat-k.lat)<1.8&&p.v<k.v+1)lane+=(p.lat>k.lat?-1:1)*2.6}
    if(!k.item&&!k.roul)for(const b of this.boxes)if(b.off<=0){const d=b.s-k.s;if(d>4&&d<26){const l=Math.round(clamp(k.lane+3*Math.sign(k.lane),-6,6)/3)*3;lane=lerp(lane,l,.75);break}}
    lane=clamp(lane,-HW+1.2,HW-1.2);T.at(k.s+la,lane,o);const want=Math.atan2(o.x-k.x,o.z-k.z),d=-wrapPi(want-k.yaw);
    I.steer=clamp(d*2.7,-1,1);I.brake=false;
    const tight=Math.abs(T.at(k.s+14,0,o).k)>.018;
    if(!k.drift)I.drift=tight&&k.v>20&&Math.abs(d)>.17&&!k.fin&&k.ground;else{I.steer=clamp(d*3.4,-1,1);I.drift=!(d*k.drift<-.22||(!tight&&k.level>0)||k.charge>3.1)}
    if(!k.ground&&k.air>.1&&!k.hop)I.drift=k.i%2===0||k.trick>0;
    if(k.item&&!k.roul&&!k.fin&&this.t>4){k.itemT-=dt;if(k.itemT<=0){I.item=true;k.itemT=.6+Math.random()*1.5;if(k.item==='kite'&&k.rank===1)I.item=false,k.item=null}}
    if(k.v<3&&this.t>1&&k.spin<=0){k.stuck+=dt;if(k.stuck>1.2){k.yaw=damp(k.yaw,k.yaw+wrapPi(k.tyaw-k.yaw),5,dt)}}else k.stuck=0;
  }
  /* karts driven on another phone: predict from the last packet, ease out the error */
  follow(k,dt){const N=k.net;for(const f of['spin','boost'])if(k[f]>0)k[f]=Math.max(0,k[f]-dt);if(k.safe>0)k.safe-=dt;if(!N)return;N.age+=dt;const a=Math.min(N.age,.35),w=N.w;
    const y=N.yaw+w*a,mx=N.x+Math.sin(N.yaw+w*a*.5)*N.v*a,mz=N.z+Math.cos(N.yaw+w*a*.5)*N.v*a;
    const e=Math.hypot(mx-k.x,mz-k.z);if(e>14){k.x=mx;k.z=mz;k.yaw=y}else{k.x+=Math.sin(k.yaw)*k.v*dt;k.z+=Math.cos(k.yaw)*k.v*dt;k.x=damp(k.x,mx,9,dt);k.z=damp(k.z,mz,9,dt)}
    k.yaw=wrapPi(k.yaw+wrapPi(y-k.yaw)*(1-Math.exp(-11*dt)));k.v=damp(k.v,N.v,12,dt);k.steer=damp(k.steer,N.st,10,dt);
    const q=this.track.project(k.x,k.z,k.hint,this.q);k.hint=q.i;k.s=q.s;k.lat=q.lat;k.gy=this.track.at(q.s,q.lat,q).y;k.off=Math.abs(k.lat)>HW+.6;
    k.y=N.air?damp(k.y,Math.max(N.y,k.gy),14,dt):damp(k.y,k.gy,22,dt);k.ground=!N.air;k.dist=N.dist+N.v*a*.95}
  pack(){return this.karts.filter(k=>this.owns(k)).map(k=>{const r=(v,p=2)=>+v.toFixed(p),w=k.drift?-k.drift*(.98+.62*k.steer*k.drift):-k.steer*k.turn;
    return[k.i,r(k.x),r(k.y),r(k.z),r(k.yaw,3),r(k.v,1),r(w*clamp(Math.abs(k.v)/9,0,1)*.84,2),r(k.steer),k.drift,r(k.charge,1),r(k.boost,1),r(k.shield,1),r(k.dist,1),k.ground?0:1,k.fin||0,r(k.spin,1)]})}
  unpack(list,from,host){if(!Array.isArray(list))return;for(const a of list){const k=Array.isArray(a)&&this.karts[a[0]];if(!k||a.length<16||!a.every(Number.isFinite)||this.owns(k)||!(k.owner===from||host))continue;if(k.owner&&k.owner!==from&&this.alive(k.owner))continue;
     k.net={x:a[1],y:a[2],z:a[3],yaw:a[4],v:a[5],w:a[6],st:a[7],dist:a[12],air:a[13],age:.03};const was=k.level,wb=k.boost;k.drift=a[8];k.charge=a[9];if(a[10]>wb+.3)this.on('boost',k,a[10]);k.boost=a[10];k.shield=a[11];if(a[14]&&!k.fin){k.fin=a[14];this.on('fin',k)}
     if(k.level>was)this.on('charge',k,k.level)}}
  bump(){const K=this.karts;for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i],b=K[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>2.15||d<1e-3||Math.abs(a.y-b.y)>1.6)continue;const nx=dx/d,nz=dz/d,o=(2.15-d)/2,wa=1+(RACERS[a.racer].sp-3)*.1,wb=1+(RACERS[b.racer].sp-3)*.1;
      const rel=(Math.sin(a.yaw)*a.v-Math.sin(b.yaw)*b.v)*nx+(Math.cos(a.yaw)*a.v-Math.cos(b.yaw)*b.v)*nz,im=clamp(rel*.5,0,7)+1.2;
      if(this.owns(a)){a.x-=nx*o;a.z-=nz*o;a.px-=nx*im*wb/wa*.6;a.pz-=nz*im*wb/wa*.6}if(this.owns(b)){b.x+=nx*o;b.z+=nz*o;b.px+=nx*im*wa/wb*.6;b.pz+=nz*im*wa/wb*.6}
      if(rel>2.5)this.on('bump',a,b,rel)}}
  fly(dt){const T=this.track,q=this.q;for(let i=this.shots.length-1;i>=0;i--){const s=this.shots[i];s.t+=dt;if(s.t>s.life){this.on('pop',s);this.shots.splice(i,1);continue}
     if(s.kind!=='jam'){const sp=s.kind==='kite'?41:47;if(s.kind==='kite'){const g=this.karts[s.tgt];let want;if(g&&Math.hypot(g.x-s.x,g.z-s.z)<20)want=Math.atan2(g.x-s.x,g.z-s.z);else{T.at(s.s+12,clamp(s.lat*.6,-4,4),q);want=Math.atan2(q.x-s.x,q.z-s.z)}const d=wrapPi(want-s.yaw);s.yaw+=clamp(d,-4.6*dt,4.6*dt)}
       s.x+=Math.sin(s.yaw)*sp*dt;s.z+=Math.cos(s.yaw)*sp*dt;T.project(s.x,s.z,s.hint,q);s.hint=q.i;const lim=WALL-.6;if(Math.abs(q.lat)>lim){const sd=Math.sign(q.lat),al=Math.atan2(T.tx[q.i],T.tz[q.i]),rx=-T.tz[q.i],rz=T.tx[q.i],ov=Math.abs(q.lat)-lim;s.x-=rx*sd*ov;s.z-=rz*sd*ov;s.yaw=2*al-s.yaw;q.lat=sd*lim;if(++s.b>5)s.t=99;this.on('bounce',s)}
       s.s=q.s;s.lat=q.lat;s.y=T.at(q.s,q.lat,q).y+(s.kind==='kite'?1.5:.7)}
     for(const k of this.karts){if(!this.owns(k)||(k.i===s.o&&s.t<(s.kind==='jam'?.8:.5)))continue;if(s.kind==='kite'&&k.i===s.o)continue;if((k.x-s.x)**2+(k.z-s.z)**2<(s.kind==='jam'?2.6:3.6)&&k.y<s.y+2.4){if(this.strike(k,s.id,s.kind))break}}}}
  rank(){this.order.sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.dist-a.dist);this.order.forEach((k,i)=>k.rank=i+1)}
}
