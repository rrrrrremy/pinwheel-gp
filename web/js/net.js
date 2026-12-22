/* One idea for every connection: each phone keeps broadcasting a single packet holding its
   whole current state plus its latest numbered events. Lost packets heal themselves.
   Links: iPhone app (peer-to-peer over Wi-Fi), Wi-Fi server (server.js), a shared Claude page, or a race code (any https page). */
const EV_KEEP=14;
export class Net{
  constructor(){this.id=Math.random().toString(36).slice(2,8);this.kind='';this.peers=new Map();this.ev=[];this.seq=0;this.state={};this.onEvent=()=>{};this.onPacket=()=>{};this.link=null;this.last=0;this.status='off'}
  async start(){
    if(window.webkit?.messageHandlers?.pinwheel){this.kind='app';const h=window.webkit.messageHandlers.pinwheel;window.pinwheelReceive=s=>{try{this.recv(JSON.parse(s))}catch{}};window.pinwheelLeft=()=>{};this.link=p=>h.postMessage({t:'send',d:JSON.stringify(p)});h.postMessage({t:'start',d:this.id});this.status='on';return}
    if(window.claude?.use){this.kind='room';this.status='wait';try{const r=await window.claude.use('room');if(r){this.room=r;this.link=p=>{r.presence({p}).catch(e=>{this.why=e?.code||'error'})};r.onPeers(c=>{for(const x of c.peers)if(!x.sameTab&&x.kind!=='agent'&&x.presence?.p)this.recv(x.presence.p,x.updatedAt);for(const x of c.left){const i=x.presence?.p?.id;if(typeof i==='string')this.peers.delete(i)}},e=>{this.status='denied';this.why=e?.code||'';this.link=null});if(this.status==='wait')this.status='on';return}}catch{}this.status='denied';return}
    if(location.protocol==='https:'||window.__peerOpts){this.kind='code';this.status='idle';return}
    if(location.protocol==='http:'){this.kind='wifi';const go=()=>{let w;try{w=new WebSocket(location.origin.replace(/^http/,'ws')+'/play')}catch{return}w.onopen=()=>{this.status='on';this.link=p=>{if(w.readyState===1&&w.bufferedAmount<20000)w.send(JSON.stringify(p))}};w.onmessage=e=>{try{this.recv(JSON.parse(e.data))}catch{}};w.onclose=()=>{this.link=null;this.status='off';setTimeout(go,2500)}};go()}
  }
  recv(p,stamp){if(!p||typeof p!=='object'||typeof p.id!=='string'||p.id===this.id||p.id.length>12||!Number.isFinite(p.n))return;const now=performance.now();let q=this.peers.get(p.id);
    if(stamp&&Date.now()-stamp>8000)return;
    if(!q){if(this.peers.size>=7)return;q={seen:now,ev:null,n:-1};this.peers.set(p.id,q)}if(p.n<=q.n&&q.n-p.n<5000)return;q.n=p.n;q.gap=now-q.seen;q.seen=now;q.p=p;
    const ev=Array.isArray(p.ev)?p.ev:[];const top=ev.reduce((m,e)=>Math.max(m,+e[0]||0),0);if(q.ev===null)q.ev=top;for(const e of ev)if(e[0]>q.ev){q.ev=e[0];this.onEvent(p.id,e[1],e[2],Array.isArray(e[3])?e[3]:[])}
    this.onPacket(p.id,p)}
  event(race,type,a){this.ev.push([++this.seq,race,type,a]);if(this.ev.length>EV_KEEP)this.ev.shift();this.last=0}
  alive(id){const q=this.peers.get(id);return!!q&&performance.now()-q.seen<4500}
  list(){return[...this.peers].filter(([id])=>this.alive(id)).map(([id,q])=>({id,...q.p}))}
  /* what the shared-page link is really doing right now */
  roomState(){if(this.status==='denied')return'denied';if(this.status==='on'&&this.room.connected?.()!==false){this.up=performance.now();return'on'}return performance.now()-(this.up||0)>12000?'denied':'wait'}
  /* ---- race codes: phones on an ordinary web page, connected straight to each other.
     A public matchmaking service introduces them; race data then goes phone to phone.
     The phone that made the code passes packets on when more than two are racing. ---- */
  lib(){return this._lib||(this._lib=new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/peerjs.min.js';s.onload=ok;s.onerror=()=>{this._lib=null;no(new Error('load'))};document.head.append(s)}))}
  drop(){clearTimeout(this.timer);const p=this.pj;this.pj=null;p?.destroy();this.conns=new Set();this.link=null;this.peers.clear()}
  say(status,why=''){this.status=status;this.why=why;this.onStatus?.()}
  wire(c,hosting){const all=this.conns,mine=()=>this.conns===all;
    c.on('open',()=>{if(!mine()||all.size>=7){c.close();return}all.add(c);this.tries=0;clearTimeout(this.timer);this.link=p=>{for(const o of all)put(o,p)};this.say('on')});
    const put=(o,p)=>{if(o.open&&!(o.dataChannel?.bufferedAmount>20000))o.send(p)};
    c.on('data',p=>{if(!mine())return;this.recv(p);if(hosting)for(const o of all)if(o!==c)put(o,p)});
    const gone=()=>{if(!mine()||!all.delete(c))return;if(hosting)this.say('hosting');else this.again()};c.on('close',gone);c.on('error',gone);c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')gone()})}
  again(){if(!this.code||(this.tries=(this.tries||0)+1)>5){this.say('failed','lost');return}this.say('joining');clearTimeout(this.timer);this.timer=setTimeout(()=>this.join(this.code,true),1500)}
  open(id,ready){const p=this.pj=id?new window.Peer(id,this.opts()):new window.Peer(this.opts());p.on('open',()=>{if(this.pj===p)ready(p)});p.on('disconnected',()=>{setTimeout(()=>{if(this.pj===p&&!p.destroyed&&p.disconnected&&!document.hidden)p.reconnect()},1500)});return p}
  opts(){return window.__peerOpts||{debug:0}}
  async create(){this.drop();this.role='host';this.say('creating');try{await this.lib()}catch{this.say('failed','net');return}
    const go=n=>{const code=String(1000+Math.floor(Math.random()*9000)),p=this.open('pinwheelgp-'+code,()=>{this.code=code;if(this.status!=='on')this.say('hosting')});
      p.on('connection',c=>this.wire(c,true));p.on('error',e=>{if(this.pj!==p)return;if(e.type==='unavailable-id'&&!this.code&&n){p.destroy();go(n-1)}else if(!this.conns.size&&!this.code)this.say('failed','net')})};this.code='';go(6)}
  async join(code,retry){this.drop();this.role='guest';this.code=code;if(!retry)this.tries=0;this.say('joining');try{await this.lib()}catch{this.say('failed','net');return}if(this.code!==code)return;
    const p=this.open(null,()=>{if(this.conns.size)return;this.wire(p.connect('pinwheelgp-'+code,{reliable:false,serialization:'json'}),false)});
    p.on('error',e=>{if(this.pj!==p||this.conns.size)return;if(e.type==='peer-unavailable'){if(retry)this.again();else this.say('failed','code')}else this.say('failed','net')});
    this.timer=setTimeout(()=>{if(this.pj===p&&!this.conns.size)this.say('failed','blocked')},14000)}
  wake(){const p=this.pj;if(p&&!p.destroyed&&p.disconnected)p.reconnect();if(this.role==='guest'&&this.code&&this.status==='failed'&&this.why==='lost'){this.tries=0;this.again()}}
  tick(fast){const now=performance.now();if(!this.link||now-this.last<(fast?45:400))return;this.last=now;this.count=(this.count||0)+1;this.link({id:this.id,n:this.count,...this.state,ev:this.ev})}
}
