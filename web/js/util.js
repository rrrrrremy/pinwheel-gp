import * as T from '../vendor/three.module.min.js';
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const wrapPi=a=>{a=(a+Math.PI)%(2*Math.PI);return a<0?a+Math.PI:a-Math.PI};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return lerp(lerp(h2(i,j),h2(i+1,j),u),lerp(h2(i,j+1),h2(i+1,j+1),u),v)}
export function fbm(x,y,o=4){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise(x,y);x=x*2.03+7.1;y=y*2.03+3.7;a*=.5}return s}

/* Join coloured parts into one mesh. part: [geometry, colour, position, rotation, scale] */
export function merge(parts,ao=.3){
  let n=0;const gs=parts.map(([g,c,p=[0,0,0],r=[0,0,0],s=1])=>{
    g=g.index?g.toNonIndexed():g.clone();
    const m=new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),Array.isArray(s)?new T.Vector3(...s):new T.Vector3(s,s,s));
    g.applyMatrix4(m);if(m.determinant()<0){const a=g.attributes.position.array,b=g.attributes.normal.array;for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){[a[i+k],a[i+3+k]]=[a[i+3+k],a[i+k]];[b[i+k],b[i+3+k]]=[b[i+3+k],b[i+k]]}}
    n+=g.attributes.position.count;return[g,new T.Color(c)]});
  const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;
  for(const[g,c]of gs){const p=g.attributes.position.array,q=g.attributes.normal.array;P.set(p,o);N.set(q,o);
    for(let i=0;i<p.length;i+=3){const k=1-ao*(.5-.5*q[i+1]);C[o+i]=c.r*k;C[o+i+1]=c.g*k;C[o+i+2]=c.b*k}o+=p.length}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));return g}

/* Rounded box; taper(x,y,z)->[x,y,z] shapes it afterwards */
export function rbox(w,h,d,r=.1,seg=4,taper){
  const g=new T.BoxGeometry(w,h,d,seg*2,seg*2,seg*2),p=g.attributes.position,v=new T.Vector3(),q=new T.Vector3();
  r=Math.min(r,w/2,h/2,d/2);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.set(clamp(v.x,-w/2+r,w/2-r),clamp(v.y,-h/2+r,h/2-r),clamp(v.z,-d/2+r,d/2-r));
    v.sub(q);if(v.lengthSq()>1e-9)v.normalize().multiplyScalar(r);v.add(q);if(taper)v.set(...taper(v.x,v.y,v.z));p.setXYZ(i,v.x,v.y,v.z)}
  // weld-average normals so the rounding shades smoothly
  g.computeVertexNormals();const m=new Map(),nn=g.attributes.normal,key=i=>`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for(let i=0;i<p.count;i++){const k=key(i),a=m.get(k)||[0,0,0];a[0]+=nn.getX(i);a[1]+=nn.getY(i);a[2]+=nn.getZ(i);m.set(k,a)}
  for(let i=0;i<p.count;i++){const a=m.get(key(i)),l=Math.hypot(...a)||1;nn.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}
  return g}
export const ball=(r=1,a=16,b=12)=>new T.SphereGeometry(r,a,b);
export const cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n);
export const cone=(r,h,n=10)=>new T.ConeGeometry(r,h,n);
export const tor=(r,t,a=8,b=20,arc=Math.PI*2)=>new T.TorusGeometry(r,t,a,b,arc);
export const caps=(r,l,a=4,b=10)=>new T.CapsuleGeometry(r,l,a,b);
export function canvasTex(w,h,draw,{repeat=true,srgb=true,aniso=8}={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;return t}
