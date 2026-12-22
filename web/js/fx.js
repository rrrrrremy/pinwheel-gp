import * as T from '../vendor/three.module.min.js';
/* one pool of soft round particles, alpha blended or glowing */
export class Particles{
  constructor(scene,n=700){this.n=n;this.i=0;this.p=Array.from({length:n},()=>({l:0}));const g=this.g=new T.BufferGeometry();for(const[k,s]of[['position',3],['color',4],['size',1]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*s),s).setUsage(T.DynamicDrawUsage));
    this.m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{h:{value:800}},
     vertexShader:'attribute vec4 color;attribute float size;varying vec4 c;uniform float h;void main(){c=color;vec4 v=modelViewMatrix*vec4(position,1.);if(c.a<1.5)c.a*=smoothstep(2.2,6.,-v.z);gl_Position=projectionMatrix*v;gl_PointSize=size*h*projectionMatrix[1][1]*.5/max(-v.z,.1);}',
     fragmentShader:`varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float g=step(1.5,c.a),a=c.a-g*2.;float s=smoothstep(1.,mix(.35,.0,g),d);s=g>.5?s*s+smoothstep(.45,.1,d)*.6:s;gl_FragColor=vec4(c.rgb*s*max(a,0.),s*a*(1.-g));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     }`});
    const o=this.o=new T.Points(g,this.m);o.frustumCulled=false;o.renderOrder=5;scene.add(o);this.c=new T.Color()}
  add(x,y,z,vx,vy,vz,life,s0,s1,col,a=.6,glow=0,grav=0){const q=this.p[this.i=(this.i+1)%this.n];this.c.set(col);Object.assign(q,{x,y,z,vx,vy,vz,l:life,L:life,s0,s1,r:this.c.r,g:this.c.g,b:this.c.b,a,glow,grav})}
  update(dt){const P=this.g.attributes.position.array,C=this.g.attributes.color.array,S=this.g.attributes.size.array;for(let i=0;i<this.n;i++){const q=this.p[i];if(q.l<=0){S[i]=0;C[i*4+3]=0;P[i*3+1]=-999;continue}q.l-=dt;const t=1-q.l/q.L;q.vy-=q.grav*dt;const dr=q.grav?1:Math.exp(-2.2*dt);q.vx*=dr;q.vz*=dr;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
     P[i*3]=q.x;P[i*3+1]=q.y;P[i*3+2]=q.z;const k=q.glow?2.4:1;C[i*4]=q.r*k;C[i*4+1]=q.g*k;C[i*4+2]=q.b*k;C[i*4+3]=Math.max(0,q.a*(1-t*t))+(q.glow?2:0);S[i]=q.s0+(q.s1-q.s0)*t}
    for(const k in this.g.attributes)this.g.attributes[k].needsUpdate=true}
  burst(x,y,z,n,cols,sp=7,size=.35,glow=0){for(let i=0;i<n;i++){const a=Math.random()*6.28,u=Math.random();this.add(x,y,z,Math.cos(a)*sp*(.3+u),3+Math.random()*sp,Math.sin(a)*sp*(.3+u),.5+Math.random()*.6,size*(.6+u),size*.3,cols[i%cols.length],.95,glow,16)}}
}
/* fading tyre marks */
export class Skids{
  constructor(scene,n=900){this.n=n;this.i=0;const g=this.g=new T.BufferGeometry();this.P=new Float32Array(n*12);this.A=new Float32Array(n*4);this.last=new Map();const I=[];for(let i=0;i<n;i++){const o=i*4;I.push(o,o+2,o+1,o+1,o+2,o+3)}
    g.setAttribute('position',new T.BufferAttribute(this.P,3).setUsage(T.DynamicDrawUsage));g.setAttribute('a',new T.BufferAttribute(this.A,1).setUsage(T.DynamicDrawUsage));g.setIndex(I);
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float v;void main(){gl_FragColor=vec4(.05,.04,.08,v);}'});this.o=new T.Mesh(g,m);this.o.frustumCulled=false;scene.add(this.o)}
  mark(key,x,y,z,rx,rz,on){const w=.16,c=[x-rx*w,y+.045,z-rz*w,x+rx*w,y+.045,z+rz*w],p=this.last.get(key);if(!on){this.last.delete(key);return}if(p){const d=(p[0]-c[0])**2+(p[2]-c[2])**2;if(d<.2)return;if(d<16){this.i=(this.i+1)%this.n;this.P.set([...p,...c],this.i*12);this.A.fill(.34,this.i*4,this.i*4+4);this.g.attributes.position.needsUpdate=true}}this.last.set(key,c)}
  update(dt){for(let i=0;i<this.A.length;i++)if(this.A[i]>0)this.A[i]=Math.max(0,this.A[i]-dt*.05);this.g.attributes.a.needsUpdate=true}
  clear(){this.A.fill(0);this.last.clear()}
}
/* HDR render, bloom, speed blur, colour finish */
export class Post{
  constructor(r){this.r=r;this.on=true;this.bloom=.6;this.boost=0;const o={type:T.HalfFloatType,depthBuffer:false};this.main=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});this.a=[0,1,2].map(()=>new T.WebGLRenderTarget(4,4,o));this.b=[0,1,2].map(()=>new T.WebGLRenderTarget(4,4,o));
    this.sc=new T.Scene();this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);
    const v='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(f,un)=>new T.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms:un,depthTest:false,depthWrite:false});
    this.mb=mk('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(t,u+o*p).rgb,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,2.1,l),1.);}',{t:{value:null},p:{value:new T.Vector2()}});
    this.mg=mk('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;c+=(texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},p:{value:new T.Vector2()}});
    this.mc=mk(`varying vec2 u;uniform sampler2D t,b0,b1,b2;uniform float k,bo,tm;
     float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
     void main(){vec2 d=u-vec2(.5,.52);float r=length(d);vec3 c=texture2D(t,u).rgb;
      if(bo>.02){vec3 s=c;for(int i=1;i<6;i++)s+=texture2D(t,u-d*float(i)*.017*bo*smoothstep(.12,.6,r)).rgb;c=s/6.;
       float a=atan(d.y,d.x)*26.,n=h(vec2(floor(a),floor(tm*18.)));c+=vec3(1.,.97,.88)*step(.80,n)*smoothstep(.36,.75,r)*bo*.34*(1.-abs(fract(a)-.5)*1.6);}
      c+=(texture2D(b0,u).rgb*.5+texture2D(b1,u).rgb*.7+texture2D(b2,u).rgb*.9)*k;
      float l=dot(c,vec3(.25,.65,.1));c=max(mix(vec3(l),c,1.16),0.);c*=1.-.26*smoothstep(.42,.95,r);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }`,{t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},k:{value:1},bo:{value:0},tm:{value:0}})}
  size(w,h){this.main.setSize(w,h);for(let i=0;i<3;i++){const d=4<<i;this.a[i].setSize(Math.max(2,w/d|0),Math.max(2,h/d|0));this.b[i].setSize(Math.max(2,w/d|0),Math.max(2,h/d|0))}}
  pass(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
  render(scene,cam,t){const r=this.r;if(!this.on){r.setRenderTarget(null);r.render(scene,cam);return}
    r.setRenderTarget(this.main);r.render(scene,cam);const am=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;
    const src=this.main.texture;if(!this.lite){this.mb.uniforms.t.value=src;this.mb.uniforms.p.value.set(1/this.main.width,1/this.main.height);this.pass(this.mb,this.a[0]);
    for(let i=0;i<3;i++){const u=this.mg.uniforms;u.t.value=i?this.a[i-1].texture:this.a[0].texture;if(i){u.p.value.set(.5/this.a[i].width,0);this.pass(this.mg,this.a[i]);u.t.value=this.a[i].texture}
      u.p.value.set(1/this.a[i].width,0);this.pass(this.mg,this.b[i]);u.t.value=this.b[i].texture;u.p.value.set(0,1/this.a[i].height);this.pass(this.mg,this.a[i])}}
    const u=this.mc.uniforms;u.t.value=src;u.b0.value=this.a[0].texture;u.b1.value=this.a[1].texture;u.b2.value=this.a[2].texture;u.k.value=this.lite?0:this.bloom;u.bo.value=this.boost;u.tm.value=t;this.pass(this.mc,null);r.shadowMap.autoUpdate=am}
}
