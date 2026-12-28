import * as THREE from 'three';
import {H,W,D,X,ZB,ZR,ZL,ZE,XE,SX,SZ,M,Geo,rng,lib,bushGeo} from './core.js';
const S0=-2.4,ST=21,SW=4.6/ST,SR=H/ST; // stairs
const DOORS=[[-1.35,0,-.35,2.3],[.35,0,1.35,2.3]],WINS=[[-3.3,.85,-1.65,2.35],[1.65,.85,3.3,2.35]],PD=[.9,0,2,2.2];
export const HOLES=[...DOORS,...WINS],PDOOR=PD;
export const nameHash=n=>rng(n*7919+13);
function shell(top){const g=new Geo(),T=-.22;
  g.box('slab',-X,T,-D,X,0,0).box('slab',XE,T,ZL,X,0,-D).box('slab',XE,T,ZE,S0,0,ZL).box('slab',2.2,T,ZE,X,0,ZL);
  const h=H+T,eh=top?2.3:h;
  g.box('facade',-X,0,-D,-X+.15,h,0).box('facade',X-.15,0,-D,X,h,0).box('facade',X-.15,0,ZE,X,eh,-D);
  g.box('facade',-X,0,-D-.12,XE,h,-D).box('facade',XE-.15,0,ZE,XE,eh,-D-.12).box('facade',XE-.15,0,ZE-.15,X,eh,ZE);
  if(top){g.box('slab',XE-.15,eh,ZE-.15,X,eh+.2,-D);g.box('facade',-X,eh,-D-.12,X,h,-D);g.box('slab',-X,h,-D,X,H,0,0xf4f4ee);
    // roof details: rim, seams, patches
    for(const b of[[-X,-D,X,-D+.12],[-X,-.12,X,0],[-X,-D,-X+.12,0],[X-.12,-D,X,0]])g.box('slab',b[0],H,b[1],b[2],H+.1,b[3],0xffffff);
    const r=rng(5);for(let i=0;i<7;i++){const x=-3+r()*5.4,z=-5+r()*4.2;g.box('slab',x,H,z,x+.5+r()*1.4,H+.012,z+.03,0x93a3a5);g.box('slab',x,H,z,x+.03,H+.012,z+.4+r()*.9,0x93a3a5)}
    g.box('slab',X-.3,H+.1,-D+.1,X-.1,H+.16,-.1,0x4b5b60)}
  g.box('terrazzo',-X+.15,0,ZB,-.08,.008,-.1,0xe6dccd).box('terrazzo',.08,0,ZB,X-.15,.008,-.1,0xe6dccd).box('white',-X,T-.02,-.01,X,.05,.025,0xe6f0f2);
  g.box('facade',-.08,0,ZB,.08,h,-.02);
  g.wall('wall',-X+.15,X-.15,0,h,ZB-.14,ZB,HOLES,0xe9f0ec);
  for(const w of WINS){g.box('glass',w[0],w[1],ZB-.09,w[2],w[3],ZB-.07);for(const x of[w[0],(w[0]+w[2])/2-.03,w[2]-.06])g.box('white',x,w[1],ZB-.12,x+.06,w[3],ZB+.03);for(const y of[w[1]-.06,w[3]-.03])g.box('white',w[0]-.06,y,ZB-.12,w[2]+.06,y+.08,ZB+.07);
    for(const s of[0,1]){const x=s?w[2]+.05:w[0]-.42;if(x<-3.7||x>3.4)continue;for(let y=w[1];y<w[3];y+=.1)g.box('paint',x,y,ZB+.01,x+.36,y+.075,ZB+.045,0x7f9ea1)}}
  for(const d of DOORS){g.box('white',d[0]-.07,0,ZB-.16,d[0],d[3]+.07,ZB+.03).box('white',d[2],0,ZB-.16,d[2]+.07,d[3]+.07,ZB+.03).box('white',d[0],d[3],ZB-.16,d[2],d[3]+.07,ZB+.03);
    const s=d[0]<0?d[0]-.02:d[2]+.02;const q=d[3]-.02;g.box('white',s-.025,0,ZB-1.02,s+.025,.8,ZB-.14,0xcfdcd8).box('white',s-.025,q-.1,ZB-1.02,s+.025,q,ZB-.14,0xcfdcd8).box('white',s-.025,.8,ZB-1.02,s+.025,q-.1,ZB-.92,0xcfdcd8).box('white',s-.025,.8,ZB-.24,s+.025,q-.1,ZB-.14,0xcfdcd8).box('glass',s-.006,.8,ZB-.92,s+.006,q-.1,ZB-.24)}
  // railing
  for(const [a,b]of[[-X+.15,-.08],[.08,X-.15]]){g.box('white',a,1.03,-.1,b,1.09,-.04).box('white',a,.1,-.09,b,.14,-.05);for(let x=a+.06;x<b;x+=.125)g.box('white',x,.14,-.08,x+.022,1.03,-.058)}
  // partition, landing, stairs
  g.wall('wall',XE,X-.15,0,eh,ZR-.12,ZR,[PD]);g.box('concrete',XE,0,ZL,X-.15,.006,ZR-.12);
  g.box('metal',X-.2,0,-8.0,X-.15,2.15,-7.02).box('paint',X-.21,0,-7.52,X-.19,2.15,-7.5,0x22282c).box('white',X-.23,2.15,-8.1,X-.15,2.25,-6.92).box('lamp',X-.18,1.1,-8.0-.09,X-.14,1.3,-8.02,0xffa040);
  if(!top)for(let i=0;i<ST;i++)g.box('concrete',S0+i*SW,Math.max(0,(i-.6)*SR),ZE,S0+(i+1)*SW+.03,(i+1)*SR,ZL-.02);
  for(let x=top?S0:-1.3;x<1.2;x+=.24)g.box('paint',x,0,ZL-.02,x+.025,1,ZL+.005,0xff7a12);g.box('paint',top?S0:-1.3,1,ZL-.03,1.22,1.05,ZL+.015,0xff7a12);
  if(top)g.box('paint',S0-.03,0,ZE,S0,1.05,ZL,0xff7a12);
  const cy=eh-.06;g.box('lamp',-.6,cy,-7.6,.6,cy+.05,-7.4);if(!top){g.box('lamp',-2.6,h-.06,-4.1,-1.4,h,-3.9).box('lamp',1.4,h-.06,-4.1,2.6,h,-3.9)}else g.box('lamp',-2.6,h-.06,-4.1,-1.4,h,-3.9).box('lamp',1.4,h-.06,-4.1,2.6,h,-3.9);
  return g}
function shellCol(top){const c=[],h=H-.22,eh=top?2.3:h,a=(x0,y0,z0,x1,y1,z1)=>c.push([x0,y0,z0,x1,y1,z1]);
  a(-X,-.22,-D,X,0,0);a(XE,-.22,ZL,X,0,-D);a(XE,-.22,ZE,S0,0,ZL);a(2.2,-.22,ZE,X,0,ZL);
  a(-X,0,-D,-X+.15,h,0);a(X-.15,0,ZE,X,eh,0);a(-X,0,-D-.12,XE,h,-D);a(XE-.15,0,ZE,XE,eh,-D-.1);a(XE-.15,0,ZE-.15,X,eh,ZE);a(-.08,0,ZB,.08,h,0);
  const wl=(x0,x1,z0,z1,hs,y1)=>{let x=x0;for(const q of hs.slice().sort((p,q)=>p[0]-q[0])){a(x,0,z0,q[0],y1,z1);a(q[0],q[3],z0,q[2],y1,z1);if(q[1]>0)a(q[0],0,z0,q[2],q[3],z1);x=q[2]}a(x,0,z0,x1,y1,z1)};
  wl(-X,X,ZB-.14,ZB,HOLES,h);wl(XE,X,ZR-.12,ZR,[PD],eh);
  a(-X,0,-.1,X,1.09,-.03);
  a(top?S0:-1.3,0,ZL-.03,1.2,1.05,ZL+.01);if(top){a(S0-.04,0,ZE,S0,1.05,ZL);a(-X,h,-D,X,H,0);a(XE,eh,ZE,X,eh+.2,-D)}
  else for(let i=0;i<ST;i++)a(S0+i*SW,Math.max(0,(i-1)*SR),ZE,S0+(i+1)*SW,(i+1)*SR,ZL-.02);
  return c}
export const COL={top:shellCol(true),std:shellCol(false)};
// slide path
export const slideTop=-H+1.12;
const curve=new THREE.CatmullRomCurve3([[-.62,.10],[-.28,.06],[.12,-.03],[.42,-.32],[SZ-.03,-.95],[SZ,-1.9],[SZ,-4]].map(([z,y])=>new THREE.Vector3(SX,slideTop+y,z)));
export const slideLen=curve.getLength();
export const slideAt=(s,o)=>s<slideLen?curve.getPointAt(s/slideLen,o):o.set(SX,slideTop-4-(s-slideLen),SZ);
function trough(pts,nrm){const prof=[];const w=.62,d=.44; // open U, lips folded outwards
  for(const[x,y]of[[-w-.13,d-.05],[-w-.1,d],[-w,d],[-w+.02,.16],[-w+.16,.02],[0,-.02],[w-.16,.02],[w-.02,.16],[w,d],[w+.1,d],[w+.13,d-.05]])prof.push([x,y]);
  const p=[],i=[],n=prof.length;pts.forEach((c,k)=>{for(const[x,y]of prof)p.push(c.x+x,c.y+nrm[k].y*y,c.z+nrm[k].z*y);if(k)for(let j=0;j<n-1;j++){const a=(k-1)*n+j,b=k*n+j;i.push(a,a+1,b,b,a+1,b+1)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(i);g.computeVertexNormals();return g}
export const END=196;
export class Tower{
  constructor(scene,inst){this.inst=inst;this.scene=scene;
    this.top=shell(true).group();this.top.position.y=-H;scene.add(this.top);
    const parts=Object.entries(shell(false).build()).map(([m,q])=>({q,m:M[m],cast:!M[m].transparent&&m!='lamp'}));inst.reg('shell',parts,80);
    const f=new Geo(),h=H-.22;f.box('slab',-X,-.22,-D,X,0,0).box('white',-X,-.24,-.01,X,.05,.025,0xe6f0f2).box('terrazzo',-X+.15,0,ZB,X-.15,.008,-.1,0xe6dccd).box('facade',-X,0,-D,-X+.15,h,0).box('facade',X-.15,0,ZE,X,h,0).box('facade',XE-.15,0,ZE-.15,X,h,ZE).box('facade',XE-.15,0,ZE,XE,h,-D).box('facade',-.08,0,ZB,.08,h,0).box('wall',-X,0,ZB-.1,X,h,ZB,0x90a5a8).box('white',-X,1,-.1,X,1.09,-.04).box('white',-X,.1,-.09,X,.6,-.06,0x9fb0b2);
    inst.reg('far',Object.entries(f.build()).map(([m,q])=>({q,m:M[m],cast:false})),700);
    const st=new Geo().box('facade',-X,-1,ZE,X,0,0,0x9fb3b6);this.strip=new THREE.Group();this.stripM=st.group();this.stripM.children[0].castShadow=false;scene.add(this.stripM);this.stripU=st.group();this.stripU.children[0].castShadow=false;scene.add(this.stripU);
    // slide: curved head + endless straight trough
    const N=40,pts=[],nr=[];for(let i=0;i<=N;i++){const c=curve.getPointAt(i/N),t=curve.getTangentAt(i/N);pts.push(c);nr.push(new THREE.Vector3(0,t.z,-t.y))}
    const head=new THREE.Mesh(trough(pts,nr),M.slide);head.castShadow=true;scene.add(head);
    const v=[new THREE.Vector3(SX,0,SZ),new THREE.Vector3(SX,-1,SZ)],n=[new THREE.Vector3(0,0,1),new THREE.Vector3(0,0,1)];this.sl=new THREE.Mesh(trough(v,n),M.slide);this.sl.frustumCulled=false;this.sl.castShadow=true;scene.add(this.sl);
    const fl=new Geo();fl.box('slide',SX-.77,-.05,SZ-.05,SX+.77,.05,SZ-.02).box('metal',SX-.5,-.14,.0,SX-.42,-.06,SZ).box('metal',SX+.42,-.14,.0,SX+.5,-.06,SZ);inst.reg('bracket',Object.entries(fl.build()).map(([m,q])=>({q,m:M[m]})),64);
    // greenery + laundry
    const L=(n,seed,fl,fr)=>[{q:bushGeo(n,.42,.75,seed,fl,fr),m:M.leaf}];
    inst.reg('bushA',L(1000,1),64);inst.reg('bushP',L(1150,2,0xf0457a,.7),64);inst.reg('bushY',L(1000,3,0xffc12e,.3),64);inst.reg('bushL',[{q:bushGeo(70,.42,.75,4),m:M.leaf,cast:false}],128);
    const pot=new Geo();pot.cyl('paint',0,0,0,.15,.3,0xb8633c,.21).cyl('soil',0,.27,0,.19,.02,0xffffff,.19);inst.reg('pot',Object.entries(pot.build()).map(([m,q])=>({q,m:M[m]})),128);
    const vine=[];{const g=bushGeo(1000,.5,1.0,9,0xf77fa6,.12),p=g.attributes.position;for(let i=0;i<p.count;i++){p.setXYZ(i,p.getX(i)*1.7,-(p.getY(i))*1.25+.35,p.getZ(i)*.36)}vine.push({q:g,m:M.leaf})}inst.reg('vine',vine,64);
    const cl=(shape)=>{const g=new THREE.ShapeGeometry(shape,2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*14)*.022*(-p.getY(i)));g.computeVertexNormals();return[{q:g,m:M.cloth,col:true}]};
    const sh=a=>{const s=new THREE.Shape();a.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return s};
    const tow=[];for(let i=0;i<=10;i++)tow.push([-.32+.064*i,0]);for(let i=10;i>=0;i--)tow.push([-.32+.064*i,-.95]);
    inst.reg('towel',cl(sh(tow)),64);inst.reg('shirt',cl(sh([[-.12,0],[.12,0],[.38,-.14],[.33,-.32],[.22,-.26],[.22,-.75],[0,-.78],[-.22,-.75],[-.22,-.26],[-.33,-.32],[-.38,-.14]])),64);inst.reg('pants',cl(sh([[-.2,0],[.2,0],[.23,-1],[.05,-1],[0,-.35],[-.05,-1],[-.23,-1]])),64);
    const ln=new Geo().box('white',-1.8,0,-.005,1.8,.01,.005);inst.reg('line',Object.entries(ln.build()).map(([m,q])=>({q,m:M[m]})),64);
    this.key=null}
  dress(n,put,lo){const r=nameHash(n),P=['potted_plant_02','calathea_orbifolia_01','potted_plant_04','fern_02','shrub_03'];
    const pl=(x,z,k,s=1)=>{if(lo){put('bushL',x,.25,z,r()*6,s*1.05);return}if(k[0]=='b'){put('pot',x,0,z,0,s);put(k,x,.24*s,z,r()*6,s)}else{if(k=='fern_02'||k=='shrub_03'){put('pot',x,0,z,0,1.2);put(k,x,.33,z,r()*6,s)}else put(k,x,0,z,r()*6,s)}};
    if(n==0){ // as on the picture: lush, pink blossom in the left bay
      pl(-3.3,-.45,'bushA',1.15);pl(-2.75,-1.1,'calathea_orbifolia_01',1);pl(-1.75,-.42,'bushP',1.2);pl(-1.2,-.5,'bushP',1.5);pl(-.5,-.45,'bushA',1.35);pl(-2.3,-.4,'bushY',.8);if(!lo)put('vine',-1.35,1.05,.02,0,.8);
      pl(.45,-.45,'bushA',1.5);pl(.6,-.95,'potted_plant_02',.75);pl(3.3,-1.05,'bushA',1.6);pl(3.35,-.42,'bushY',1.0);return}
    for(const s of[-1,1]){const base=s<0?-1.9:1.9,mode=(n==1||n==2)?(n==1?0:(s<0?1:2)):[0,1,2,1,2,1,3][Math.floor(r()*7)];
      if(mode==0||mode==3){put('line',base,2.75,-.42,0,1);const k=lo?4:7;for(let i=0;i<k;i++){const t=['shirt','towel','pants'][Math.floor(r()*3)],c=[0xd9dcd8,0x41648f,0x9c4440,0xdfe2e2,0x86a8c0,0xb79a63,0x2c3a50,0xb98790,0xe6e8e6][Math.floor(r()*9)];put(t,base-1.45+i*(2.9/(k-1)),2.75,-.42,(r()-.5)*.35,.85+r()*.2,c)}}
      if(mode!=3){const c=1+Math.floor(r()*3)+(mode==1?2:0);for(let i=0;i<c;i++){const k=r()<.55?['bushA','bushP','bushY'][Math.floor(r()*3)]:P[Math.floor(r()*P.length)];const x=base+(r()-.5)*2.6,bu=k[0]=='b';pl(x,r()<.75?(bu?-.45:-.68):-1.0,k,(bu?.85:.7)+r()*.35)}}
      if(!lo&&r()<.28)put('vine',base+(r()-.5)*1.4,1.05,.02,0,.8);
      if(!lo&&r()<.4)put('plastic_monobloc_chair_01',base+(r()-.5)*2.4,0,-.85,r()*6,1);if(!lo&&r()<.3)put('exterior_aircon_unit',base+.55*s,2.75,ZB+.25,0,1);if(!lo&&r()<.25)put('wooden_crate_01',s*3.3,0,-1.1,r(),.8)}}
  update(n,extra,force,title){const k=n+'|'+title;if(!force&&k==this.key)return;this.key=k;n=Math.max(0,n);const I=this.inst,m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color(),v=new THREE.Vector3(),sc=new THREE.Vector3();I.begin();
    const a=Math.max(0,n-22),b=n+(title?75:48),mo=title?14:7;
    for(let i=Math.max(0,a);i<=b;i++){const y=-(i+1)*H;if(i>0){I.put('shell',m.makeTranslation(0,y,0));if(i>1)I.put('bracket',m)}
      if(true){this.dress(i,(k,x,yy,z,ry,s,col)=>{e.set(0,ry,0);I.put(k,m.compose(v.set(x,y+yy,z),q.setFromEuler(e),sc.setScalar(s)),col!==undefined?c.set(col):undefined)},Math.abs(i-n)>mo)}}
    
    const f0=Math.max(1,a-150),f1=b+500;for(let i=f0;i<a;i++)I.put('far',m.makeTranslation(0,-(i+1)*H,0));for(let i=b+1;i<=f1;i++)I.put('far',m.makeTranslation(0,-(i+1)*H,0));
    this.stripM.position.y=-(f1+1)*H-.3;this.stripM.scale.y=60000;const up=(f0-1)*H;this.stripU.visible=up>H*2;this.stripU.position.y=-H-.3;this.stripU.scale.y=Math.max(1,up-.3);
    const y0=slideTop-3.95,ya=Math.min(y0,-(n-160)*H);this.sl.position.y=ya;this.sl.scale.y=Math.max(1,ya+END);
    extra&&extra(I);I.end()}
}
