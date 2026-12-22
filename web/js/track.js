import * as T from '../vendor/three.module.min.js';
import {clamp,lerp,smooth} from './util.js';
/* Points are [x, z, height]. Everything else on a course is placed by fraction of a lap. */
export const TRACKS=[
 {id:'cove',name:'Citrus Cove',blurb:'Lemon groves, white villages, sea air',theme:'cove',laps:3,
  pts:[[-150,20,3],[-152,-50,4],[-115,-130,7],[-20,-152,12],[50,-104,17],[104,-140,15],[180,-112,9],[192,-24,6],[126,18,8],[60,-12,12],[0,-42,10],[-54,-14,6],[-42,54,4],[40,86,4],[84,146,3],[4,190,3],[-104,166,3],[-146,92,3]],
  pads:[[.075,0],[.33,-3],[.47,3],[.80,0]],ramps:[.60,.90],boxes:[.13,.38,.54,.73]},
 {id:'canyon',name:'Copper Canyon',blurb:'Sunset mesas and a long, fast drop',theme:'canyon',laps:3,
  pts:[[-184,10,5],[-178,-80,9],[-104,-150,15],[-32,-112,21],[-44,-36,23],[22,2,19],[82,-48,14],[92,-138,10],[170,-164,8],[216,-84,7],[172,0,11],[184,90,15],[112,144,12],[40,92,8],[-24,134,6],[-104,152,5],[-166,92,4]],
  pads:[[.06,0],[.30,3],[.52,-3],[.86,0]],ramps:[.41,.93],boxes:[.12,.35,.57,.78]},
 {id:'aurora',name:'Aurora Pass',blurb:'Lantern-lit snow under northern lights',theme:'aurora',laps:3,
  pts:[[-20,-184,10],[80,-178,13],[164,-122,19],[136,-44,24],[58,-74,22],[-6,-34,18],[46,40,13],[140,46,10],[184,120,8],[112,182,6],[24,132,5],[-50,172,6],[-134,152,8],[-172,72,12],[-104,24,15],[-88,-46,14],[-160,-90,11],[-114,-168,9]],
  pads:[[.05,0],[.27,0],[.48,3],[.70,-3]],ramps:[.36,.80],boxes:[.10,.31,.55,.75]}];
export const HW=8,WALL=12.5,RAMP_N=7,RAMP_H=1.7;
export class Track{
  constructor(def){
    this.def=def;const c=new T.CatmullRomCurve3(def.pts.map(p=>new T.Vector3(p[0],p[2],p[1])),true,'centripetal');c.arcLengthDivisions=2000;
    const len=c.getLength(),n=this.n=Math.round(len/2);this.len=len;this.ds=len/n;
    const P=c.getSpacedPoints(n);this.x=new Float32Array(n);this.y=new Float32Array(n);this.z=new Float32Array(n);
    for(let i=0;i<n;i++){this.x[i]=P[i].x;this.y[i]=P[i].y;this.z[i]=P[i].z}
    this.blur(this.y,6);
    this.tx=new Float32Array(n);this.tz=new Float32Array(n);this.k=new Float32Array(n);
    for(let i=0;i<n;i++){const a=(i+n-1)%n,b=(i+1)%n,dx=this.x[b]-this.x[a],dz=this.z[b]-this.z[a],l=Math.hypot(dx,dz);this.tx[i]=dx/l;this.tz[i]=dz/l}
    for(let i=0;i<n;i++){const a=(i+n-1)%n,b=(i+1)%n;/* + = turning right */this.k[i]=(this.tx[i]*(this.tz[b]-this.tz[a])-this.tz[i]*(this.tx[b]-this.tx[a]))/(2*this.ds)}
    this.blur(this.k,5);this.bank=Float32Array.from(this.k,k=>-clamp(k*4,-.13,.13));
    this.ramps=def.ramps.map(f=>Math.round(f*n)%n);
    this.pads=def.pads.map(([f,l])=>({s:f*len,lat:l}));
  }
  blur(a,r){const n=a.length;for(let p=0;p<2;p++){const b=Float32Array.from(a);for(let i=0;i<n;i++){let s=0;for(let j=-r;j<=r;j++)s+=b[(i+j+n)%n];a[i]=s/(2*r+1)}}}
  /* world position of (distance along lap, sideways offset); + lateral = right */
  at(s,lat=0,out={}){s=((s%this.len)+this.len)%this.len;const f=s/this.ds,i=Math.floor(f)%this.n,j=(i+1)%this.n,t=f-Math.floor(f);
    const tx=lerp(this.tx[i],this.tx[j],t),tz=lerp(this.tz[i],this.tz[j],t);
    out.x=lerp(this.x[i],this.x[j],t)-tz*lat;out.z=lerp(this.z[i],this.z[j],t)+tx*lat;
    out.y=lerp(this.y[i],this.y[j],t)+lat*lerp(this.bank[i],this.bank[j],t)+this.ramp(s,lat);
    out.tx=tx;out.tz=tz;out.yaw=Math.atan2(tx,tz);out.k=lerp(this.k[i],this.k[j],t);return out}
  ramp(s,lat){if(Math.abs(lat)>4.6)return 0;for(const r of this.ramps){const d=s/this.ds-r;if(d>=0&&d<RAMP_N)return RAMP_H*Math.pow(d/RAMP_N,1.3)}return 0}
  /* where is (x,z) on the lap? hint keeps it local and cheap */
  project(x,z,hint,out={}){const n=this.n;let b=0,bd=1e9;
    const lo=hint<0?0:hint-14,hi=hint<0?n-1:hint+14;
    for(let q=lo;q<=hi;q++){const i=((q%n)+n)%n,dx=x-this.x[i],dz=z-this.z[i],d=dx*dx+dz*dz;if(d<bd){bd=d;b=i}}
    const dx=x-this.x[b],dz=z-this.z[b],a=dx*this.tx[b]+dz*this.tz[b],lat=-dx*this.tz[b]+dz*this.tx[b];
    out.i=b;out.s=((b*this.ds+a)%this.len+this.len)%this.len;out.lat=lat;return out}
  /* distance from the centre line, whole lap */
  near(x,z){let b=0,bd=1e9;for(let i=0;i<this.n;i+=2){const dx=x-this.x[i],dz=z-this.z[i],d=dx*dx+dz*dz;if(d<bd){bd=d;b=i}}return{d:Math.sqrt(bd),i:b}}
}
