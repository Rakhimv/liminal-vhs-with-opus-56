import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MODELS,TEX} from './assets.gen.js';
export const H=4.2,W=7.76,D=5.6,X=W/2,ZB=-1.5,ZR=-6.9,ZL=-8.1,ZE=-9.3,XE=-3.35,SX=1.98,SZ=.56;
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// ---- materials
export const M={};export const texs={};
// a lost request must not cost the player two levels: five tries, ~15 s
export const grab=async u=>{for(let k=0;;k++){try{const r=await fetch(u,{cache:k?'reload':'default'});if(!r.ok)throw new Error(u+' '+r.status);return await r.arrayBuffer()}catch(e){if(k>3||!location.protocol.startsWith('http'))throw e;await new Promise(r=>setTimeout(r,1000*2**k))}}};
export const img=async u=>{const s=URL.createObjectURL(new Blob([await grab(u)],{type:'image/webp'})),i=new Image();i.src=s;try{await i.decode()}finally{URL.revokeObjectURL(s)}return i};
export async function loadTextures(aniso,tick){
  await Promise.all(Object.entries(TEX).map(async([k,u])=>{const t=new THREE.Texture(await img(u));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(k.endsWith('_d'))t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;texs[k]=t;tick()}));
  const T=(n,s,c,o={})=>{const m=new THREE.MeshStandardMaterial({map:texs[n+'_d'],normalMap:texs[n+'_n'],color:c,roughness:.85,vertexColors:true,...o});m.userData.s=s;return m};
  const P=(c,o={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.6,vertexColors:true,...o});m.userData.s=1;return m};
  Object.assign(M,{
    facade:T('concrete_wall_007',3,0xd6e8ec),slab:T('white_plaster_rough_01',2.4,0xdbe8ea),wall:T('painted_plaster_wall',2.5,0xffffff),
    concrete:T('concrete_floor_worn_001',2.5,0xffffff),laminate:T('laminate_floor_02',2,0xffffff,{roughness:.5}),carpet:T('dirty_carpet',2,0xe8d9a0,{roughness:1}),
    yellow:T('white_plaster_rough_01',2.4,0xe3cf7a),tiles:T('square_tiles',1.6,0xd2f3f5,{roughness:.22}),
    terrazzo:T('terrazzo_tiles',1.8,0xffffff,{roughness:.4}),grass:T('leafy_grass',1.6,0xb4d89c),soil:T('farm_soil',1.5,0xffffff,{roughness:1}),sand:T('playground_sand',1.4,0xffedc8,{roughness:1}),
    white:P(0xf1f5f3),paint:P(0xffffff),metal:P(0xaab4b8,{metalness:.8,roughness:.35}),
    glass:P(0x9fd0dc,{transparent:true,opacity:.28,roughness:.06,metalness:.1,depthWrite:false}),
    water:P(0x2fc0d0,{transparent:true,opacity:.62,roughness:.05,depthWrite:false}),
    cloth0:P(0xffffff,{roughness:1}),
    lamp:P(0xffffff,{emissive:0xfff1d0,emissiveIntensity:1.3}),
    slide:new THREE.MeshStandardMaterial({color:0xff7d0c,roughness:.42,emissive:0x3a1500,side:THREE.DoubleSide}),
    leaf:P(0xffffff,{side:THREE.DoubleSide,roughness:.65}),cloth:new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:.95}),
  });
}
// ---- geometry batching by material, box UVs in metres
const F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
export class Geo{
  constructor(){this.g={}}
  b(m){return this.g[m]??={p:[],n:[],u:[],c:[],i:[]}}
  box(m,x0,y0,z0,x1,y1,z1,col=0xffffff){const b=this.b(m),s=M[m].userData.s||1,c=new THREE.Color(col);
    for(const [a,e,f]of F){const k=b.p.length/3;const A=a?0:e?1:2,lo=[x0,y0,z0],hi=[x1,y1,z1],U=(A+1)%3,V=(A+2)%3,sg=a+e+f;
      for(const [p,q]of[[0,0],[1,0],[1,1],[0,1]]){const v=[0,0,0];v[A]=sg>0?hi[A]:lo[A];v[U]=p?hi[U]:lo[U];v[V]=q?hi[V]:lo[V];b.p.push(...v);b.n.push(a,e,f);
        if(A==0)b.u.push(v[2]/s,v[1]/s);else if(A==1)b.u.push(v[0]/s,v[2]/s);else b.u.push(v[0]/s,v[1]/s);b.c.push(c.r,c.g,c.b)}
      sg>0?b.i.push(k,k+1,k+2,k,k+2,k+3):b.i.push(k,k+2,k+1,k,k+3,k+2)}return this}
  add(m,geo,mat,col=0xffffff){const b=this.b(m),k=b.p.length/3,g=geo.index?geo:mergeIdx(geo),c=new THREE.Color(col),v=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(mat);
    const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,C=g.attributes.color;
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(mat);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();b.n.push(v.x,v.y,v.z);b.u.push(U?U.getX(i):0,U?U.getY(i):0);C?b.c.push(C.getX(i),C.getY(i),C.getZ(i)):b.c.push(c.r,c.g,c.b)}
    for(let i=0;i<g.index.count;i++)b.i.push(k+g.index.getX(i));return this}
  cyl(m,x,y,z,r,h,col,r2=r,seg=16){return this.add(m,new THREE.CylinderGeometry(r2,r,h,seg),new THREE.Matrix4().makeTranslation(x,y+h/2,z),col)}
  ball(m,x,y,z,r,col,sy=1){return this.add(m,new THREE.SphereGeometry(r,14,10),new THREE.Matrix4().makeTranslation(x,y,z).scale(new THREE.Vector3(1,sy,1)),col)}
  // wall in plane z=const with rectangular holes [x0,y0,x1,y1]
  wall(m,x0,x1,y0,y1,z0,z1,holes=[],col){const xs=[...new Set([x0,x1,...holes.flatMap(h=>[h[0],h[2]])])].filter(x=>x>=x0&&x<=x1).sort((a,b)=>a-b);
    for(let i=0;i<xs.length-1;i++){const a=xs[i],b=xs[i+1],hs=holes.filter(h=>h[0]<=a&&h[2]>=b).sort((p,q)=>p[1]-q[1]);let y=y0;for(const h of hs){if(h[1]>y)this.box(m,a,y,z0,b,h[1],z1,col);y=h[3]}if(y<y1)this.box(m,a,y,z0,b,y1,z1,col)}return this}
  build(){const o={};for(const[m,b]of Object.entries(this.g)){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setIndex(b.i);o[m]=g}return o}
  group(){const G=new THREE.Group();for(const[m,g]of Object.entries(this.build())){const e=new THREE.Mesh(g,M[m]);e.castShadow=!M[m].transparent&&m!='lamp';e.receiveShadow=true;G.add(e)}return G}
}
const mergeIdx=g=>{g.setIndex([...Array(g.attributes.position.count).keys()]);return g};
// ---- instanced model library
export const lib={};
const flt=(a,n)=>{const o=new Float32Array(a.count*n);for(let i=0;i<a.count;i++){o[i*n]=a.getX(i);o[i*n+1]=a.getY(i);if(n>2)o[i*n+2]=a.getZ(i)}return new THREE.BufferAttribute(o,n)};
export async function loadModels(tick){const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);await MeshoptDecoder.ready;
  await Promise.all(Object.entries(MODELS).map(async([k,u])=>{const buf=await grab(u),g=await L.parseAsync(buf,'');g.scene.updateMatrixWorld(true);const by=new Map(),bb=new THREE.Box3();
    g.scene.traverse(o=>{if(!o.isMesh)return;const s=o.geometry,q=new THREE.BufferGeometry();q.setAttribute('position',flt(s.attributes.position,3));q.setAttribute('normal',flt(s.attributes.normal,3));q.setAttribute('uv',s.attributes.uv?flt(s.attributes.uv,2):new THREE.BufferAttribute(new Float32Array(s.attributes.position.count*2),2));q.setIndex(s.index);q.applyMatrix4(o.matrixWorld);q.computeBoundingBox();bb.union(q.boundingBox);const a=by.get(o.material)||[];a.push(q);by.set(o.material,a)});
    const c=bb.getCenter(new THREE.Vector3());const parts=[...by].map(([m,a])=>{const q=a.length>1?mergeGeometries(a.map(e=>e.toNonIndexed())):a[0];q.translate(-c.x,-bb.min.y,-c.z);if(m.alphaTest||m.alphaMode=='MASK'){m.alphaTest=.4}m.envMapIntensity=1;return{q,m}});
    lib[k]={parts,size:bb.getSize(new THREE.Vector3())};tick()}))}
export class Instancer{
  constructor(scene){this.s=scene;this.m={}}
  reg(name,parts,cap=64){this.m[name]={n:0,cap,parts:parts.map(p=>this.mk(p,cap))}}
  mk(p,cap){const e=new THREE.InstancedMesh(p.q,p.m,cap);e.frustumCulled=false;e.castShadow=p.cast??!(p.m.transparent);e.receiveShadow=true;e.count=0;if(p.col)e.setColorAt(0,new THREE.Color(1,1,1));e.userData.p=p;this.s.add(e);return e}
  begin(names){for(const k in this.m)if(!names||names.includes(k))this.m[k].n=0}
  put(name,mat,col){let e=this.m[name];if(!e){if(!lib[name])return;this.reg(name,lib[name].parts,16);e=this.m[name]}
    if(e.n>=e.cap){e.cap*=2;e.parts=e.parts.map(o=>{const w=this.mk(o.userData.p,e.cap);w.instanceMatrix.array.set(o.instanceMatrix.array);if(o.instanceColor)w.instanceColor.array.set(o.instanceColor.array);this.s.remove(o);o.dispose();return w})}
    for(const o of e.parts){o.setMatrixAt(e.n,mat);if(col&&o.userData.p.col)o.setColorAt(e.n,col)}e.n++}
  end(){for(const k in this.m){const e=this.m[k];for(const o of e.parts){o.count=e.n;o.visible=e.n>0;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}}}
}
// leafy bush with optional blossoms, vertex coloured
export function bushGeo(n,rx,ry,seed,flower,fr=.2){const r=rng(seed),p=[],no=[],c=[],A=new THREE.Vector3(),n1=new THREE.Vector3(),t=new THREE.Vector3(),s=new THREE.Vector3(),C=new THREE.Color();
  for(let i=0;i<n;i++){const u=r()*6.283,v=Math.acos(1-1.7*r()),q=.45+.55*Math.cbrt(r());A.set(Math.sin(v)*Math.cos(u)*rx*q,ry*(.55+Math.cos(v)*.5*q),Math.sin(v)*Math.sin(u)*rx*q);n1.set(A.x,A.y-ry*.3,A.z).normalize();t.set(r()-.5,r()*.9-.2,r()-.5).add(n1.clone().multiplyScalar(.7)).normalize();s.crossVectors(t,n1);if(s.lengthSq()<.01)s.set(1,0,0);s.normalize();
    const f=flower&&q>.8&&r()<fr,B=n<100?2:1,l=(f?.05:.06+r()*.055)*B,w=(f?.03:.017+r()*.012)*B;f?C.set(flower).offsetHSL((r()-.5)*.03,0,(r()-.5)*.12):C.setHSL(.24+r()*.1,.5+r()*.2,.08+q*.12+r()*.05);
    const a=A.clone(),at=(q,z)=>A.clone().addScaledVector(t,l*q).addScaledVector(s,w*z).addScaledVector(n1,Math.abs(z)*w*.45-q*q*l*.25),b=at(.3,1),d=at(.3,-1),b2=at(.68,.8),d2=at(.68,-.8),e=at(1,0),mm=at(.5,0);
    for(const V of B>1?[a,b,e,a,e,d]:[a,b,mm,b,b2,mm,b2,e,mm,a,mm,d,d,mm,d2,d2,mm,e]){p.push(V.x,V.y,V.z);no.push(n1.x,n1.y,n1.z);c.push(C.r,C.g,C.b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(no,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}
