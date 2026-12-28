import { open } from './shot.mjs';
const out=process.argv[2]; const { b, g, errs } = await open('#test'); try{
const views = await g.evaluate(()=>{const T=G.TH,v=(o,d,a,h=0)=>[o.x+Math.sin(a)*d,G.height(o.x+Math.sin(a)*d,o.z-Math.cos(a)*d)+1.65+h,o.z-Math.cos(a)*d,a+Math.PI,-.12,1];return{door:v(T.doors[0],4,T.doors[0].a+Math.PI+.5),tv:v(T.tv,2.6,2),stairs:v(T.stairs,8,T.stairs.a+1.9),pool:v(T.pool,8,1,1),ring:v(T.ring,7.5,1,.8)}});
for(const[n,a]of Object.entries(views)){await g.evaluate(a=>G.shot(a.slice(0,5),!!a[5]),a);await g.screenshot({path:`${out}/t_${n}.png`});}
// monster standing / running, close
for(const[n,st,d]of[['m0',1,6],['m1',2,6],['m2',2,40]]){await g.evaluate((st,d)=>{G.beast.st=st;G.beast.x=21-.863*d;G.beast.z=14+.505*d;G.beast.yaw=-2.1+Math.PI+.4;G.beast.phase=2.2;G.beast.draw(0,1000);G.shot([21,G.height(21,14)+1.65,14,-2.1,.02],true)},st,d);await g.screenshot({path:`${out}/t_${n}.png`});}
console.log(await g.evaluate(()=>{const P=G.pl,K=G.keys,B=G.beast,o={};
 B.st=0; // physics: climb the stairs, wade the pool, use a door
 const S=G.TH.stairs;P.x=S.x-Math.sin(S.a)*1.2;P.z=S.z+Math.cos(S.a)*1.2;P.y=G.height(P.x,P.z);P.yaw=S.a;P.ground=true;K.KeyW=true;let top=0;for(let i=0;i<400;i++){G.simulate(1/120);top=Math.max(top,P.y-S.y)}o.stairsTop=top.toFixed(2);o.fellBack=(P.y-G.height(P.x,P.z)).toFixed(2);
 K.KeyW=false;while(G.rag)G.simulate(1/60);K.KeyW=true; const Q=G.TH.pool;P.x=Q.x-Math.sin(Q.a)*5;P.z=Q.z+Math.cos(Q.a)*5;P.y=G.height(P.x,P.z);P.yaw=Q.a;P.vx=P.vz=0;let lo=9;for(let i=0;i<260;i++){G.simulate(1/120);lo=Math.min(lo,P.y-Q.y)}o.poolIn=lo.toFixed(2);o.poolStuck=Math.hypot(P.x-Q.x,P.z-Q.z).toFixed(2);K.Space=true;for(let i=0;i<300;i++)G.simulate(1/120);K.Space=false;o.poolOut=Math.hypot(P.x-Q.x,P.z-Q.z).toFixed(2);
 const D=G.TH.doors;P.x=D[0].x-Math.sin(D[0].a)*2;P.z=D[0].z+Math.cos(D[0].a)*2;P.y=G.height(P.x,P.z);P.yaw=D[0].a;P.vx=P.vz=0;P.ground=true;for(let i=0;i<100;i++)G.simulate(1/120);o.doorTo=Math.hypot(P.x-D[1].x,P.z-D[1].z).toFixed(2);K.KeyW=false;
 // chase: reaches a player hidden deep in the hut, behind the hut and behind pillar A
 const H=G.HUT,at=d=>[H.x+Math.sin(H.yaw)*d,H.z-Math.cos(H.yaw)*d];const run=(name,sx,sz,tx,tz)=>{Object.assign(B,{st:2,x:sx,z:sz,t:4,tick:0,target:null});let t=0;while(t<60&&Math.hypot(B.x-tx,B.z-tz)>1.3){B.simulate(1/60,[{id:0,x:tx,z:tz}]);t+=1/60}o[name]=t.toFixed(1)+'s/'+(Math.hypot(sx-tx,sz-tz)/8.9).toFixed(1)};
 run('toHut',...at(60),...at(16));run('outOfHut',...at(16),...at(25));run('pillar',-30,9.08,-6.5,9.08);run('open',-60,60,20,40);B.st=0;return o}));
console.log(errs.length?errs:'no errors');}finally{await b.close()}
