import * as THREE from 'three';
import {H,X,D,ZB,ZR,XE,M,Geo,rng,lib,bushGeo} from './core.js';import {HOLES,PDOOR} from './tower.js';
export const THEMES=[
 {id:'home',n:'Квартира'},{id:'garden',n:'Огород'},{id:'sand',n:'Песочница'},{id:'pool',n:'Бассейн'},{id:'balls',n:'Сухой бассейн'},
 {id:'yellow',n:'Жёлтые комнаты'},{id:'jungle',n:'Джунгли'},{id:'school',n:'Класс'},{id:'phones',n:'Телефонная'},{id:'empty',n:'Пустой этаж'}];
export const themeOf=n=>n<10?THEMES[n]:THEMES[(n*7+Math.floor(n/10)*3)%10];
const Hc=H-.22;
function skin(g,top,fl,wall,wc=0xffffff,ceil='white'){const e=.012,x0=-X+.15,x1=X-.15,h=Hc,eh=top?2.3:h;
  g.box(fl,x0,0,-D,x1,e,ZB-.14).box(fl,XE,0,ZR,x1,e,-D);
  g.box(wall,x0,0,-D,x0+e,h,ZB-.14,wc).box(wall,x1-e,0,ZR,x1,h>eh?eh:h,-D,wc).box(wall,x1-e,0,-D,x1,h,ZB-.14,wc).box(wall,x0,0,-D,XE,h,-D+e,wc).box(wall,XE,0,ZR,XE+e,eh,-D,wc);
  if(top)g.box(wall,XE,eh,-D,x1,h,-D+e,wc);
  g.wall(wall,x0,x1,0,h,ZB-.14-e,ZB-.14,HOLES,wc).wall(wall,XE,x1,0,eh,ZR,ZR+e,[PDOOR],wc);
  g.box(ceil,x0,h-e,-D,x1,h,ZB-.14).box(ceil,XE,eh-e,ZR,x1,eh,-D);
  g.box('white',x0,0,-D+e,x0+.03,.09,ZB-.14).box('white',x1-.03,0,ZR,x1,.09,ZB-.14).box('white',XE,0,ZR,PDOOR[0],.09,ZR+.03).box('white',PDOOR[2],0,ZR,x1,.09,ZR+.03)}
const CROPS=[['Морковь',0xff7a1a],['Томаты',0xe0281f],['Капуста',0x8fcf6a],['Подсолнух',0xffc51f],['Тыква',0xf08a18]];
function crop(t){const g=new Geo(),r=rng(t*31+7),B=(n,rx,ry,y,s)=>g.add('leaf',bushGeo(n,rx,ry,s),new THREE.Matrix4().makeTranslation(0,y,0));
  if(t==0){for(const[x,z]of[[-.12,-.1],[.13,-.08],[0,.13]]){g.cyl('paint',x,-.05,z,.02,.1,CROPS[0][1],.042,10);g.add('leaf',bushGeo(40,.1,.34,3+x*9),new THREE.Matrix4().makeTranslation(x,.02,z))}}
  if(t==1){g.box('paint',-.015,0,-.015,.015,1.05,.015,0xa98352);B(150,.22,.95,.08,11);for(let i=0;i<11;i++){const a=r()*6.28;g.ball('paint',Math.cos(a)*.19,.25+r()*.65,Math.sin(a)*.19,.045,CROPS[1][1])}}
  if(t==2){g.ball('paint',0,.14,0,.15,0x9fd37b,.85);for(let i=0;i<14;i++){const a=i*2.4,l=new THREE.SphereGeometry(.17,8,5,0,6.3,0,1.1),m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(.09+.05*(i%2),.03+.012*(i%4),0)).multiply(new THREE.Matrix4().makeRotationZ(-.75-(i%3)*.2));g.add('leaf',l,m,i%2?0x5f9f49:0x79b85c)}}
  if(t==3){g.cyl('paint',0,0,0,.022,1.5,0x4f8b35,.016,8);for(let i=0;i<7;i++){const a=i*2.3;g.add('leaf',new THREE.SphereGeometry(.13,8,4,0,6.3,0,.9),new THREE.Matrix4().makeTranslation(Math.cos(a)*.13,.3+i*.15,Math.sin(a)*.13).multiply(new THREE.Matrix4().makeRotationY(-a)),0x4c8f34)}
    const f=new THREE.Matrix4().makeTranslation(0,1.5,.05).multiply(new THREE.Matrix4().makeRotationX(1.15));g.add('paint',new THREE.CylinderGeometry(.115,.1,.05,20),f,0x4a2a12);for(let i=0;i<18;i++){const p=new THREE.SphereGeometry(.09,6,4);p.scale(1,.12,.32);g.add('paint',p,f.clone().multiply(new THREE.Matrix4().makeRotationY(i*.349)).multiply(new THREE.Matrix4().makeTranslation(.18,0,0)),CROPS[3][1])}}
  if(t==4){B(90,.36,.3,.0,17);for(const[x,z,s]of[[-.13,.08,.17],[.17,-.06,.13]]){for(let i=0;i<9;i++){const a=i*.698;g.ball('paint',x+Math.cos(a)*s*.42,s*.72,z+Math.sin(a)*s*.42,s*.62,CROPS[4][1],1.1)}g.cyl('paint',x,s*1.25,z,.02,.08,0x5d7a35,.014,6)}}
  return g.group()}
const cropCache={};const getCrop=t=>(cropCache[t]??=crop(t)).clone();
export class Room{
  constructor(n,game){this.n=n;this.game=game;this.t=themeOf(n);this.g=new THREE.Group();this.g.position.y=-(n+1)*H;this.models=[];this.col=[];this.act=[];this.light=[0xfff0d8,14];this.tick=null;
    const g=new Geo();this[this.t.id](g,rng(n*131+5),n==0);this.g.add(g.group());
    for(const m of this.models)if(m.solid!==false&&lib[m.k]){const s=lib[m.k].size,c=Math.abs(Math.cos(m.ry)),q=Math.abs(Math.sin(m.ry)),w=(s.x*c+s.z*q)*m.s/2,d=(s.x*q+s.z*c)*m.s/2;this.col.push([m.x-w,m.y,m.z-d,m.x+w,m.y+s.y*m.s,m.z+d])}}
  put(k,x,z,ry=0,s=1,y=0,solid=true){if(k=='rubber_duck_toy')return;this.models.push({k,x,y,z,ry,s,solid})}
  dispose(){this.g.traverse(o=>{if(o.isMesh&&!o.userData.keep&&!o.userData.shared)o.geometry.dispose()})}
  home(g,r,top){skin(g,top,'laminate','wall',0xdfe8d2);
    this.put('Sofa_01',-2.35,-5.05,0);this.put('CoffeeTable_01',-2.35,-3.85,0,.9);this.put('Television_01',-2.3,-2.0,Math.PI,1,.55);this.put('painted_wooden_cabinet',2.95,-2.05,Math.PI,.9);g.box('paint',-2.9,0,-2.35,-1.7,.55,-1.7,0x6b4a32);this.col.push([-2.9,0,-2.35,-1.7,.55,-1.7]);
    this.put('wooden_bookshelf_worn',-1.2,-6.65,0);this.put('vintage_day_bed',3.05,-4.6,Math.PI/2);this.put('potted_plant_02',-3.25,-2.2,0,1);this.put('ArmChair_01',-.55,-4.0,-Math.PI/2);this.put('electric_stove',-2.6,-6.5,0);this.put('boombox',2.95,-2.05,Math.PI,1,lib.painted_wooden_cabinet.size.y*.9,false);
    // wall carpet
    const c=[0x8c1f24,0xd8b978,0x27375a,0x8c1f24,0xc9a35d];for(let i=0;i<5;i++)g.box('cloth0',3.70-.004*i-.012,1.15+.12*i,-5.5+.16*i,3.70-.004*i,2.75-.12*i,-3.7-.16*i,c[i]);
    for(let i=0;i<4;i++)g.box('cloth0',-3.4+.14*i,.012+.003*i,-4.9+.12*i,-1.2-.14*i,.018+.003*i,-2.9-.12*i,c[i]);
    if(lib.wall_clock)this.put('wall_clock',-3.5,-4,Math.PI/2,1,2,false)}
  garden(g,r,top){skin(g,top,'grass','wall',0xdff0e6);const st=this.game.garden(this.n);
    const beds=[[-3.35,-5.3,-.45,-4.35],[-3.35,-3.55,-.45,-2.6],[2.35,-6.4,3.45,-2.6]];let id=0;
    for(const[x0,z0,x1,z1]of beds){g.box('paint',x0,0,z0,x1,.4,z0+.05,0x9a6a3e).box('paint',x0,0,z1-.05,x1,.4,z1,0x9a6a3e).box('paint',x0,0,z0,x0+.05,.4,z1,0x9a6a3e).box('paint',x1-.05,0,z0,x1,.4,z1,0x9a6a3e).box('soil',x0+.05,0,z0+.05,x1-.05,.34,z1-.05);this.col.push([x0,0,z0,x1,.4,z1]);
      const L=x1-x0>z1-z0,k=L?4:5;for(let i=0;i<k;i++){const x=L?x0+(x1-x0)*(i+.5)/k:(x0+x1)/2,z=L?(z0+z1)/2:z0+(z1-z0)*(i+.5)/k,my=id++;const p=st[my]??={t:(my*3+this.n)%5,b:Date.now()-(my%6==5?5e3:6e4)};let mesh=null,mt=-1;
        const age=()=>p.b?Math.min(1,(Date.now()-p.b)/45000):0;
        this.act.push({x,y:.5,z,label:()=>!p.b?'E  посадить: '+CROPS[p.t][0].toLowerCase():age()<1?CROPS[p.t][0]+' растёт, '+Math.round(age()*100)+'%':'E  собрать: '+CROPS[p.t][0].toLowerCase(),
          act:()=>{if(!p.b){p.b=Date.now();this.game.sfx.pop(300)}else if(age()>=1){p.b=0;p.t=(p.t+1)%5;this.game.harvest();this.game.sfx.pop(620)}this.game.save()}});
        (this.gr??=[]).push(()=>{if(!p.b){if(mesh){this.g.remove(mesh);mesh=null;mt=-1}return}if(mt!=p.t){if(mesh)this.g.remove(mesh);mesh=getCrop(p.t);mesh.traverse(o=>o.userData.shared=true);mesh.position.set(x,.34,z);mesh.rotation.y=my*1.7;this.g.add(mesh);mt=p.t}const s=.12+.88*age();mesh.scale.setScalar(s)})}}
    this.tick=()=>{for(const f of this.gr)f()};
    this.put('watering_can_metal_01',.6,-3.1,.6);this.put('garden_gnome',-3.45,-3.95,1.4,1);this.put('compost_bag_02',-2.9,-6.4,.3);this.put('rusted_spade_01',-.3,-6.3,.4,1,0,false);this.put('wooden_bucket_01',1.6,-2.1,0);this.put('concrete_cat_statue',.4,-6.55,.4,1);this.put('planter_box_01',-1.6,-6.5,0);
    g.box('lamp',-3.2,2.9,-4.85,-.6,2.94,-4.75,0xffd0f0).box('lamp',-3.2,2.9,-3.1,-.6,2.94,-3,0xffd0f0);for(const x of[-3,-.8])for(const z of[-4.8,-3.05])g.box('white',x,2.94,z-.005,x+.01,Hc,z+.005);this.light=[0xffe6f0,16]}
  sand(g,r,top){skin(g,top,'terrazzo','wall',0xffe2b8);const x0=-3.3,x1=1.9,z0=-5.45,z1=-2.35,h=.42,nx=104,nz=62;
    for(const b of[[x0-.12,z0-.12,x1+.12,z0],[x0-.12,z1,x1+.12,z1+.12],[x0-.12,z0,x0,z1],[x1,z0,x1+.12,z1]]){g.box('paint',b[0],0,b[1],b[2],h,b[3],0xf26a1b);this.col.push([b[0],0,b[1],b[2],h,b[3]])}
    for(const[x,z]of[[x0-.06,z0-.06],[x1+.06,z0-.06],[x0-.06,z1+.06],[x1+.06,z1+.06]])g.cyl('paint',x,0,z,.13,h+.06,0x2f8fc4);
    const geo=new THREE.PlaneGeometry(x1-x0,z1-z0,nx,nz);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2);const p=geo.attributes.position,uv=geo.attributes.uv,key='s'+this.n,sv=this.game.sandS[key];
    const hs=this.game.sandS[key]=sv||Float32Array.from({length:p.count},(_,i)=>{const x=p.getX(i),z=p.getZ(i);return .3+.045*Math.sin(x*2.1+1)*Math.cos(z*2.7)+.02*Math.sin(x*7+z*5)+.34*Math.exp(-((x+2.1)**2+(z+4.4)**2)*3)});
    for(let i=0;i<p.count;i++){p.setY(i,hs[i]);uv.setXY(i,p.getX(i)/1.4,p.getZ(i)/1.4)}geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(p.count*3).fill(1),3));geo.computeVertexNormals();
    const me=new THREE.Mesh(geo,M.sand);me.castShadow=me.receiveShadow=true;this.g.add(me);
    const at=(x,z)=>{const i=Math.round((x-x0)/(x1-x0)*nx),j=Math.round((z-z0)/(z1-z0)*nz);return hs[Math.min(nz,Math.max(0,j))*(nx+1)+Math.min(nx,Math.max(0,i))]};
    const cas=this.game.castles[this.n]??=[[-.4,-4.2,0],[-.05,-4.5,0],[-.75,-4.5,0]];const cg=new THREE.Group();this.g.add(cg);
    const mk=([x,z,rt])=>{const q=new Geo();q.cyl('sand',0,-.1,0,.17,.36,0xffffff,.13,24);for(let i=0;i<6;i++){const a=i*1.047;q.box('sand',Math.cos(a)*.1-.028,.25,Math.sin(a)*.1-.028,Math.cos(a)*.1+.028,.31,Math.sin(a)*.1+.028)}const e=q.group();e.position.set(x,at(x,z),z);e.rotation.y=rt;cg.add(e);return e};cas.forEach(mk);
    this.sandbox={x0,x1,z0,z1,at,castle:(x,z)=>{cas.push([x,z,Math.random()*6]);if(cas.length>60){cas.shift();cg.remove(cg.children[0])}mk(cas.at(-1));this.game.sfx.pop(180);this.game.save()},
      dig:(x,z,d)=>{for(let i=0;i<p.count;i++){const dx=p.getX(i)-x,dz=p.getZ(i)-z,q=dx*dx+dz*dz;if(q<.25){hs[i]=Math.min(1.1,Math.max(.03,hs[i]+d*Math.exp(-q*22)))}}
        for(let j=1;j<nz;j++)for(let i=1;i<nx;i++){const k=j*(nx+1)+i;const dx=p.getX(k)-x,dz=p.getZ(k)-z;if(dx*dx+dz*dz>.5)continue;for(const o of[1,-1,nx+1,-nx-1]){const s=hs[k]-hs[k+o];if(s>.045){const m=(s-.045)*.25;hs[k]-=m;hs[k+o]+=m}}}
        for(let i=0;i<p.count;i++)p.setY(i,hs[i]);p.needsUpdate=true;geo.computeVertexNormals();cg.children.forEach(e=>e.position.y=at(e.position.x,e.position.z))}};
    const T=(x,z,f)=>{const q=new Geo();f(q);const e=q.group();e.position.set(x,at(x,z),z);e.rotation.y=r()*6;this.g.add(e)};
    T(.7,-3,q=>q.cyl('paint',0,0,0,.11,.24,0xe02c3c,.15).cyl('sand',0,.2,0,.13,.03));T(1.25,-3.6,q=>q.cyl('paint',0,0,0,.09,.2,0x2a86d8,.12));T(-1.4,-3,q=>q.box('paint',-.02,.02,-.25,.02,.05,.12,0xffd12e).box('paint',-.07,.01,.12,.07,.04,.3,0xffd12e));
    T(1,-4.8,q=>{q.box('paint',-.2,.09,-.12,.2,.2,.12,0xffc31f).box('paint',.06,.2,-.11,.2,.34,.11,0x2a86d8);for(const x of[-.13,.13])for(const z of[-.13,.13])q.ball('paint',x,.07,z,.075,0x20262a)});
    this.put('rubber_duck_toy',-2.9,-2.9,1,1.4,.34,false);this.put('football',2.7,-3.2,0);this.put('painted_wooden_chair_01',2.8,-5.2,-1.2);this.light=[0xffe2b0,17]}
  pool(g,r,top){skin(g,top,'tiles','tiles',0xffffff,'tiles');const x0=-3.55,x1=1.9,z0=-5.5,z1=-2.5,h=.95;
    for(const b of[[x0,z0,x1,z0+.25],[x0,z1-.25,x1,z1],[x0,z0,x0+.25,z1],[x1-.25,z0,x1,z1]]){g.box('tiles',b[0],0,b[1],b[2],h,b[3]);this.col.push([b[0],0,b[1],b[2],h,b[3]])}
    g.box('tiles',x0,0.012,z0,x1,.05,z1,0x9fe6ee);for(let i=0;i<4;i++){const a=[x1+.9-i*.24,0,-4.6,x1+1.14-i*.24-.0,.2+i*.2,-3.4];g.box('tiles',x1,0,-4.6,x1+.96-i*.24,.24*(i+1),-3.4);this.col.push([x1,0,-4.6,x1+.96-i*.24,.24*(i+1),-3.4])}
    for(let i=0;i<3;i++){g.box('tiles',x1-.25-.3*(3-i),.05,-4.6,x1-.25,.25*(i+1),-3.4);this.col.push([x1-.25-.3*(3-i),0,-4.6,x1-.25,.25*(i+1),-3.4])}
    const w=new THREE.PlaneGeometry(x1-x0-.5,z1-z0-.5,60,36);w.rotateX(-Math.PI/2);w.setAttribute('color',new THREE.BufferAttribute(new Float32Array(w.attributes.position.count*3).fill(1),3));const m=new THREE.Mesh(w,M.water);m.position.set((x0+x1)/2,.8,(z0+z1)/2);m.receiveShadow=true;this.g.add(m);
    this.water={x0:x0+.25,x1:x1-.25,z0:z0+.25,z1:z1-.25,y:.8};const P=w.attributes.position,du=[];for(let i=0;i<0;i++)du.push({k:'rubber_duck_toy',x:-2.8+i*.8,z:-4.8+(i*1.3%1.6),ry:i,s:1.6,y:.78,solid:false});this.dyn=du;
    this.tick=t=>{for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);P.setY(i,.014*Math.sin(x*4+t*1.6)+.012*Math.sin(z*5.2-t*1.3+x)+.006*Math.sin(x*11-z*9+t*2.4))}P.needsUpdate=true;w.computeVertexNormals();du.forEach((d,i)=>{d.y=.775+.015*Math.sin(t*1.5+i);d.ry+=.002;d.x+=Math.sin(t*.2+i*2)*.0008})};
    this.put('lifebuoy',3.55,-3,Math.PI/2,1,1.2,false);this.put('plastic_monobloc_chair_01',2.9,-5.4,-.6);this.put('WetFloorSign_01',2.7,-2.3,.4);this.put('calathea_orbifolia_01',3.3,-6.4,0);this.light=[0xc9f6ff,18]}
  balls(g,r,top){skin(g,top,'terrazzo','wall',0xcfe6ff);const x0=-3.5,x1=1.7,z0=-5.45,z1=-2.4,h=.75;for(const b of[[x0,z0,x1,z0+.18],[x0,z1-.18,x1,z1],[x0,z0,x0+.18,z1],[x1-.18,z0,x1,z1]]){g.box('paint',b[0],0,b[1],b[2],h,b[3],0x2f8fd8);this.col.push([b[0],0,b[1],b[2],h,b[3]])}
    for(let i=0;i<2;i++){g.box('paint',x1,0,-4.4,x1+.6-i*.3,.25*(i+1),-3.5,0xffc62b);this.col.push([x1,0,-4.4,x1+.6-i*.3,.25*(i+1),-3.5])}
    this.pit={x0:x0+.18,x1:x1-.18,z0:z0+.18,z1:z1-.18,n:900};this.put('garden_gnome',2.9,-5.6,-.5,1.2);this.light=[0xffffff,16]}
  yellow(g,r,top){skin(g,top,'carpet','yellow',0xffffff,'yellow');for(const[a,b,c,d]of[[-3.73,-4.1,-1.7,-3.95],[-.4,-5.4,-.25,-3.2],[.9,-3.5,2.6,-3.35],[-2.2,-6.9,-2.05,-5.3]]){g.box('yellow',a,0,b,c,Hc,d);this.col.push([a,0,b,c,Hc,d])}
    for(const[x,z]of[[-2.8,-5],[-1.2,-2.6],[1.6,-5.3],[-.9,-6.2],[2.9,-2.4]])g.box('lamp',x-.55,Hc-.05,z-.18,x+.55,Hc-.01,z+.18);this.put('plastic_monobloc_chair_01',-2.9,-5,1.1);this.put('cardboard_box_01',3,-6.2,.3);this.light=[0xffe78c,20];this.hum=1}
  jungle(g,r,top){skin(g,top,'grass','wall',0xa9cfae);const K=['calathea_orbifolia_01','fern_02','shrub_03','shrub_sorrel_01','potted_plant_02','anthurium_botany_01','flower_empodium'];
    for(let i=0;i<30;i++){const x=-3.4+r()*6.8,z=-6.5+r()*4.6;if(x<XE+.3&&z<-5.3)continue;if(Math.abs(x-1.2-.5*Math.sin(z))<.75)continue;const k=i<2?'anthurium_botany_01':K[Math.floor(r()*5)];this.put(k,x,z,r()*6,1+r()*.9,0,false)}
    this.bushes=[];for(let i=0;i<12;i++){const x=i%2?3.1+r()*.4:-3.3+r()*1.6;this.bushes.push([['bushA','bushP','bushY'][i%3],x,0,-6.2+r()*4.2,r()*6,.95+r()*.5])}this.put('concrete_cat_statue',.1,-5.6,.5,1.3);this.light=[0xe4ffd0,15]}
  school(g,r,top){skin(g,top,'laminate','wall',0xd8ead6);g.box('paint',-2.9,.95,-6.89,.5,2.15,-6.86,0x24463a).box('white',-2.95,.9,-6.89,.55,.95,-6.78);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=-2.7+i*1.55,z=-4.7+j*1.5;this.put('SchoolDesk_01',x,z,Math.PI);this.put('SchoolChair_01',x,z+.62,Math.PI)}
    this.put('metal_office_desk',2.75,-6.0,0,.8);this.put('wall_clock',1.0,-6.84,0,1,2.6,false);this.put('potted_plant_04',3.3,-2.2,0,1.3);for(let i=0;i<9;i++)g.box('paint',-2.6+i*.32,1.7-.09*(i%3),-6.858,-2.45+i*.32,1.72-.09*(i%3),-6.855,0xf2f2ea);this.light=[0xf2ffe9,15]}
  phones(g,r,top){skin(g,top,'terrazzo','wall',0x9fc4cf);const P=[[-2.6,-5.35,0],[-1.2,-5.9,.2],[.1,-6.0,-.15],[-3.1,-3.4,Math.PI/2],[3.1,-3.6,-Math.PI/2]];const Q=['Гудок. На том конце кто-то дышит в такт вашим шагам.','«Вы опять перепутали этаж», — говорит голос.','Слышно, как где-то внизу катятся с горки.','Детский голос считает этажи. Он дошёл до сорока тысяч.','«Не смотрите вниз. Там красиво»'];
    P.forEach(([x,z,a],i)=>{this.put('korean_public_payphone_01',x,z,a,1.15,.85);g.box('metal',x-.22,0,z-.2,x+.22,.85,z+.2);this.col.push([x-.22,0,z-.2,x+.22,.85,z+.2]);this.act.push({x,y:1.3,z,label:()=>'E  снять трубку',act:()=>{this.game.sfx.ring();this.game.msg(Q[(i+this.n)%5],5)}})});this.light=[0xcfeaff,11]}
  empty(g,r,top){skin(g,top,'concrete','concrete',0xffffff,'concrete');this.put('wooden_crate_01',-3,-5.0,.2);this.put('cardboard_box_01',-2.2,-5.2,.7);this.put('wooden_bucket_01',2.9,-6.2,0);this.light=[0xffffff,14]}
}
