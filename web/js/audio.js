/* Everything you hear is synthesised here, including the original music. */
export class Sound{
  constructor(){this.c=null;this.mute=false}
  start(){if(this.c){this.c.resume?.();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.c=new A();this.out=c.createGain();this.out.gain.value=.8;const k=c.createDynamicsCompressor();this.out.connect(k);k.connect(c.destination);
    this.mus=c.createGain();this.mus.gain.value=.3;this.mus.connect(this.out);this.sfx=c.createGain();this.sfx.gain.value=.55;this.sfx.connect(this.out);
    const n=this.nb=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    // engine: two detuned voices through a filter; skid: filtered noise
    const e=this.eng={g:c.createGain(),f:c.createBiquadFilter(),o:[]};e.g.gain.value=0;e.f.type='lowpass';e.f.frequency.value=500;e.f.connect(e.g);e.g.connect(this.sfx);for(const[t,m,v]of[['sawtooth',1,.5],['square',.5,.35],['triangle',2.01,.3]]){const o=c.createOscillator(),g=c.createGain();o.type=t;g.gain.value=v;o.connect(g);g.connect(e.f);o.start();e.o.push([o,m])}
    const s=this.skid={g:c.createGain(),f:c.createBiquadFilter()},b=c.createBufferSource();b.buffer=n;b.loop=true;s.f.type='bandpass';s.f.frequency.value=1500;s.f.Q.value=2.5;s.g.gain.value=0;b.connect(s.f);s.f.connect(s.g);s.g.connect(this.sfx);b.start();this.step=0;this.next=c.currentTime+.1;this.tempo=1;this.song=0}
  toggle(){this.mute=!this.mute;if(this.out)this.out.gain.value=this.mute?0:.8}
  engine(v,boost,on,skid,off){if(!this.c)return;const t=this.c.currentTime,f=52+Math.abs(v)*4.4+(boost?38:0);for(const[o,m]of this.eng.o)o.frequency.setTargetAtTime(f*m*(off?.93+Math.random()*.1:1),t,.06);this.eng.f.frequency.setTargetAtTime(320+Math.abs(v)*42+(boost?900:0),t,.08);this.eng.g.gain.setTargetAtTime(on?.13:0,t,.1);this.skid.g.gain.setTargetAtTime(on?skid:0,t,.05)}
  tone(f,d,{to=f,type='triangle',v=.3,at=0,out=this.sfx}={}){if(!this.c)return;const c=this.c,t=(at||c.currentTime),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.03)}
  hiss(d,{f=1200,to=f,q=1,v=.3,at=0,type='bandpass',out=this.sfx}={}){if(!this.c)return;const c=this.c,t=at||c.currentTime,b=c.createBufferSource(),g=c.createGain(),l=c.createBiquadFilter();b.buffer=this.nb;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);l.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);b.connect(l);l.connect(g);g.connect(out);b.start(t,Math.random()*.5,d+.05)}
  play(n,x=1){const T=(...a)=>this.tone(...a),H=(...a)=>this.hiss(...a);if(!this.c)return;const t=this.c.currentTime;
    ({tap(){T(620,.08,{to:820,v:.18})},beep(){T(440,.22,{type:'square',v:.16})},go(){T(880,.6,{type:'square',v:.2});T(1320,.6,{v:.2})},
     boost(){H(.7,{f:500,to:3600,v:.42});T(150,.45,{to:520,type:'sawtooth',v:.16})},charge(){T(500+x*170,.12,{to:760+x*220,v:.2})},hop(){T(210,.1,{to:330,v:.16})},trick(){[660,880,1180].forEach((f,i)=>T(f,.13,{at:t+i*.06,v:.16}))},
     box(){[700,1050,1400].forEach((f,i)=>T(f,.14,{at:t+i*.05,v:.2}));H(.2,{f:4000,v:.1})},item(){T(988,.1,{v:.22});T(1480,.25,{at:t+.09,v:.22})},roll(){T(560+Math.random()*500,.05,{type:'square',v:.06})},
     hit(){H(.4,{f:900,to:160,v:.6});T(420,.6,{to:70,type:'sawtooth',v:.22})},block(){T(1600,.3,{to:500,v:.3})},wall(){H(.16,{f:300,to:110,v:.55,type:'lowpass'})},shot(){T(300,.22,{to:900,v:.25})},gust(){H(.8,{f:2400,to:200,v:.7});T(240,.6,{to:180,type:'sawtooth',v:.24});T(303,.6,{to:220,type:'sawtooth',v:.2})},shield(){T(500,.4,{to:1300,type:'sine',v:.28})},
     land(){H(.14,{f:240,to:90,v:.5,type:'lowpass'})},lap(){[784,988,1175,1568].forEach((f,i)=>T(f,.2,{at:t+i*.09,v:.22}))},fin(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>T(f,.32,{at:t+i*.13,type:'square',v:.13}))}}[n]||(()=>{}))()}
  /* sixteen-step sequencer, three short original tunes, one per course */
  music(on){if(!this.c||!on){if(this.c)this.next=Math.max(this.next,this.c.currentTime+.05);return}const c=this.c;const S=[
     {b:.118,root:57,ch:[[0,4,7,11],[5,9,12,16],[2,5,9,12],[7,11,14,17]],m:[12,-1,16,-1,14,16,-1,19,-1,16,-1,14,12,-1,11,-1, 9,-1,12,-1,17,-1,16,14,-1,12,-1,9,-1,-1,7,-1, 14,-1,17,-1,16,14,-1,12,-1,14,-1,17,21,-1,19,-1, 19,-1,18,19,-1,14,-1,11,-1,14,-1,17,-1,-1,-1,-1],w:'square'},
     {b:.124,root:52,ch:[[0,3,7,10],[-2,2,5,10],[-4,0,3,8],[-5,-1,2,7]],m:[12,-1,-1,15,-1,14,-1,12,10,-1,12,-1,7,-1,-1,-1, 10,-1,-1,14,-1,12,-1,10,9,-1,10,-1,5,-1,-1,-1, 8,-1,12,-1,15,-1,14,12,-1,15,-1,19,-1,17,15,-1, 14,-1,11,-1,14,-1,17,-1,19,-1,17,-1,14,-1,11,-1],w:'sawtooth'},
     {b:.112,root:55,ch:[[0,7,12,14],[-3,4,9,12],[-7,0,5,9],[-5,2,7,12]],m:[19,-1,-1,-1,14,-1,16,-1,-1,12,-1,-1,14,-1,-1,-1, 16,-1,-1,-1,12,-1,14,-1,-1,9,-1,-1,7,-1,9,-1, 17,-1,-1,-1,16,-1,12,-1,-1,9,-1,12,-1,-1,-1,-1, 14,-1,16,-1,19,-1,-1,-1,21,-1,19,-1,14,-1,-1,-1],w:'triangle'}][this.song];
    const hz=n=>440*2**((n-69)/12);if(this.next<c.currentTime-.3)this.next=c.currentTime+.05;
    while(this.next<c.currentTime+.18){const i=this.step%64,t=this.next,b=S.b/this.tempo,ch=S.ch[i>>4],o={at:t,out:this.mus};
      if(i%4===0)this.tone(150,.16,{to:45,type:'sine',v:.75,...o});if(i%8===4)this.hiss(.13,{f:1900,v:.34,q:.7,...o});if(i%2)this.hiss(.035,{f:8000,v:.12,type:'highpass',...o});
      if([0,3,6,8,11,14].includes(i%16))this.tone(hz(S.root-12+ch[0]+(i%16===11?7:i%16===14?12:0)),b*1.8,{type:'triangle',v:.55,...o});
      if(i%4===2)for(const n of ch)this.tone(hz(S.root+n),b*1.4,{type:'triangle',v:.10,...o});
      const m=S.m[i];if(m>=0){this.tone(hz(S.root+m+(this.step%128>63&&i%16>11?12:0)),b*1.9,{type:S.w,v:.13,...o});this.tone(hz(S.root+m+12),b*1.2,{type:'sine',v:.07,...o})}
      this.next+=b;this.step++}}
}
