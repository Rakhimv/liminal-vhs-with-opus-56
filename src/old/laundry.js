import * as THREE from 'three';import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {noise3} from './noise3.js';
const X0=-.6,X1=2.6,Z0=-1.74,Z1=3.3;
const GL=`
uniform sampler2D pano;uniform float t;
vec3 sky(vec3 d,float l){return textureLod(pano,vec2(atan(d.x,-d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),l).rgb;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+71.7));}
float ns(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*u*(u*(u*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x),u.y);}`;
const tileMat=(wall,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:`varying vec3 w;varying vec4 r;uniform mat4 tm;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;r=tm*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:GL+`varying vec3 w;varying vec4 r;uniform sampler2D rt;
 const vec2 TS=${wall?'vec2(.098,.148)':'vec2(.112,.104)'};const vec3 SUN=normalize(vec3(-.12,.10,-.99));
 float hgt(vec2 p){vec2 q=p/TS,f=fract(q),id=floor(q);vec2 e=min(f,1.-f)*TS;float b=smoothstep(0.,.009,e.x)*smoothstep(0.,.009,e.y);
  float h=b*.0021+dot(f-.5,h2(id)-.5)*${wall?'.0050':'.0017'}*b;h+=(ns(p*${wall?'vec2(15.,5.)':'vec2(17.,15.)'}+id*3.7)-.5)*${wall?'.0035':'.0011'}*b;
  ${wall?'h+=(ns(p*vec2(110.,22.)+id)-.5)*.0010*b;':`vec2 k=p+vec2(ns(p*13.),ns(p*13.+9.))*.10;float a=1.-abs(2.*ns(k*11.)-1.),c=1.-abs(2.*ns(k*19.+31.)-1.);float m=smoothstep(.45,.75,ns(p*4.3+3.));h+=(pow(a,14.)*.0007+pow(c,16.)*.0005)*m;h+=(1.-b)*.0009*ns(p*60.);`}
  return h;}
 void main(){vec3 V=normalize(w-cameraPosition);vec2 p=${wall?'WP':'w.xz'};float dist=length(w-cameraPosition);
  float e=max(.0007,dist*.0005);float h=hgt(p),hx=hgt(p+vec2(e,0.)),hy=hgt(p+vec2(0.,e));vec2 g=vec2(hx-h,hy-h)/e;g*=1./(1.+dist*.05);
  vec2 q=p/TS,f=fract(q),id=floor(q);vec2 ed=min(f,1.-f)*TS;float grout=1.-smoothstep(.0012,.0034+dist*.0006,min(ed.x,ed.y));float rn=h1(id+3.);
  ${wall?`vec3 N=normalize(NRM+TX*(-g.x)+vec3(0.,1.,0.)*(-g.y));vec3 R=reflect(V,N);R.y=-abs(R.y)*.75-.035;R=normalize(R);
   vec3 s=sky(R,2.2);s=mix(s,sky(normalize(R+vec3(0.,.05,0.)),4.),.35);float lo=smoothstep(1.75,1.05,w.y);
   vec3 base=mix(vec3(.55,.33,.37),vec3(.15,.225,.315),lo)*(.80+.32*rn);float F=.34+.5*pow(1.-max(dot(-V,N),0.),3.);float stk=smoothstep(.30,.72,ns(p*vec2(19.,8.)+id*5.1));
   vec3 c=base*.66+s*F*vec3(1.25,.90,.90)*mix(.40+1.25*stk,.26,lo);c=mix(c,mix(vec3(.42,.17,.16),vec3(.13,.17,.23),lo),grout*.75);float bt=smoothstep(.10,.0,abs(w.y-1.42+.05*ns(p*21.)))+smoothstep(.72,.9,ns(p*vec2(60.,33.)))*step(min(ed.x,ed.y),.012)*lo*.35;c+=vec3(1.,.58,.42)*bt*.42*stk;float sp=pow(max(dot(normalize(reflect(V,N)),normalize(vec3(.25,.02,-1.))),0.),90.);c+=vec3(1.,.72,.55)*sp*.25;c*=.85+.15*smoothstep(0.,.5,w.y);gl_FragColor=vec4(c,1.);`
  :`vec3 N=normalize(vec3(-g.x,1.,-g.y));vec3 R=reflect(V,N);if(R.y<.0)R.y=-R.y*.4;R=normalize(R);
   vec3 s=sky(R,1.5+dist*.25);vec2 uv=r.xy/r.w+N.xz*vec2(.16,.22);vec4 o=texture2D(rt,clamp(uv,.002,.998));o+=texture2D(rt,clamp(uv+vec2(.004,.006),.002,.998))+texture2D(rt,clamp(uv+vec2(-.004,.010),.002,.998));o/=3.;o.rgb=min(o.rgb,vec3(.62));s=s*(1.-o.a)+o.rgb;
   float nv=max(dot(-V,N),0.);float F=.035+.80*pow(1.-nv,4.4);
   float occ=1.;{vec2 a=vec2(w.x-0.,max(max(-.62-w.z,w.z-1.8),0.));float dd=length(max(a,0.));occ*=mix(.36,1.,smoothstep(0.,.30,dd));}
   vec3 teal=mix(vec3(.038,.120,.118),vec3(.048,.140,.137),rn);teal=mix(teal,vec3(.085,.17,.225),smoothstep(1.2,-1.6,w.z)*.55);
   vec3 c=teal*(1.-mix(.38,.05,smoothstep(1.4,-1.2,w.z))*grout)*occ*1.06;c+=s*F*(1.-grout*.45)*mix(.55,1.,occ);
   vec3 Hs=normalize(SUN-V);float hs=max(dot(N,Hs),0.);float fil=smoothstep(.10,.42,length(g))*smoothstep(-.2,.75,-g.y/max(length(g),1e-4));
   float tw=ns(p*37.+5.);float far=smoothstep(1.9,-1.5,w.z);vec2 kk=p+(vec2(ns(p*9.),ns(p*9.+17.))-.5)*.11;
   float s1=1.-abs(2.*ns(kk*vec2(23.,15.))-1.),s2=1.-abs(2.*ns(kk*vec2(13.,27.)+40.)-1.);float wd=.968-.010*dist;kk+=0.;
   float stro=smoothstep(wd,.995,s1)*smoothstep(.52,.72,ns(p*33.+7.))+smoothstep(wd,.995,s2)*smoothstep(.54,.74,ns(p*31.+57.));stro*=smoothstep(.35,.62,ns(p*3.7+2.));
   float lw=.0016+dist*.0009;float gx=smoothstep(lw,lw*.25,ed.x)*smoothstep(.50,.70,ns(vec2(id.x*3.1,p.y*30.))),gy=smoothstep(lw,lw*.25,ed.y)*smoothstep(.36,.62,ns(vec2(p.x*22.,id.y*5.3)));
   float shim=.85+.15*sin(t*.7+tw*25.);float gz=pow(1.-nv,1.5);c+=vec3(.92,.80,.84)*(stro*clamp(gz*1.9,.03,.62)+(gx*.62+gy*.62)*mix(.10,1.,far)*clamp(gz*2.6,.12,1.))*shim*mix(.35,1.,occ);
   c+=vec3(1.,.74,.66)*pow(hs,420.)*.35*occ;gl_FragColor=vec4(c,1.);`}
 }`.replace('WP','vec2(dot(w,TX),w.y)')});
// raymarched cloud tuft: smooth union of blobs, eroded by 3D noise
const puffMat=(u,small)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`precision highp sampler3D;varying vec3 w;uniform sampler3D n3;uniform vec4 bl[8];uniform vec3 c0,hf;uniform float t,sd,ns,wh;uniform vec3 pl;
 float map(vec3 p){float d=9.;for(int i=0;i<8;i++){if(bl[i].w<=0.)break;float a=length((p-bl[i].xyz)*vec3(1.,1.12,1.))-bl[i].w;float k=bl[i].w*.35;float h=clamp(.5+.5*(d-a)/k,0.,1.);d=mix(d,a,h)-k*h*(1.-h);}return d;}
 float den(vec3 p){float R=bl[0].w;vec3 q=p/R*ns+sd;vec4 a=texture(n3,q*.19+vec3(t*.004,-t*.006,0.)),b=texture(n3,q*.55-vec3(0.,t*.012,0.));float e=(a.r*.6+b.r*.28+b.g*.12)-.50;float d=map(p)/R;d-=e*${small?'2.3':'.80'};${small?'d+=.10;':''}return clamp(-d*${small?'1.35':'5.5'},0.,1.)*smoothstep(0.,.10,(p.y+c0.y+.002)/R*1.2);}
 void main(){vec3 ro=cameraPosition-c0,rd=normalize(w-cameraPosition);vec3 iv=1./rd,a=(-hf-ro)*iv,b=(hf-ro)*iv,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(mx.x,min(mx.y,mx.z));if(rd.y<0.)t1=min(t1,(-c0.y-ro.y)/rd.y);if(t1<=t0)discard;
  const int S=${small?12:26};float dt=(t1-t0)/float(S);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float T=1.;vec3 c=vec3(0.);float R=bl[0].w;vec3 L=normalize(vec3(-.40,.62,-.35));
  for(int i=0;i<S;i++){vec3 p=ro+rd*(t0+dt*(float(i)+j));float d=den(p);if(d>.01){float o=0.,s=R*${small?'.24':'.20'};vec3 q=p;for(int k=0;k<${small?2:4};k++){q+=L*s;o+=den(q)*s;s*=1.6;}o/=R;
    float li=exp(-o*3.2),sf=exp(-o*1.0);float y=clamp((p.y+c0.y)/(hf.y*1.7),0.,1.);float core=smoothstep(.15,-.75,map(p)/R);
    vec3 amb=mix(vec3(.20,.42,.40),vec3(.62,.42,.50),smoothstep(.05,.75,y));vec3 col=${small?'mix(vec3(.30,.22,.26),vec3(.56,.335,.345),sf)*(.66+.34*li)+vec3(.13,.07,.065)*li':'amb*(.46+.26*y)+vec3(1.,.66,.62)*li*.46*smoothstep(.0,.55,y)+vec3(.55,.36,.36)*sf*.26+wh*vec3(.02,.125,.075)*(1.-smoothstep(.30,.85,y))*sf'};
    float al=1.-exp(-d*dt/R*${small?'4.6':'15.'});c+=T*al*col;T*=1.-al;if(T<.015)break;}}
  float A=1.-T;if(A<.004)discard;gl_FragColor=vec4(c/A,A);}`});
export{tileMat};export class Laundry{
 init(R,im){this.R=R;const S=this.scene=new THREE.Scene();
  const pt=this.pano=new THREE.Texture(im);pt.colorSpace=THREE.SRGBColorSpace;pt.wrapS=THREE.RepeatWrapping;pt.anisotropy=4;pt.needsUpdate=true;
  this.t={value:0};const N=64,n3=new THREE.Data3DTexture(noise3(N),N,N,N);n3.format=THREE.RGBAFormat;n3.minFilter=n3.magFilter=THREE.LinearFilter;n3.wrapS=n3.wrapT=n3.wrapR=THREE.RepeatWrapping;n3.unpackAlignment=1;n3.needsUpdate=true;this.n3=n3;
  // sky with two-phase flow so the clouds slowly billow
  const sm=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{pano:{value:pt},t:this.t,boost:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
   fragmentShader:GL+`varying vec3 d;uniform float boost;vec3 at(vec2 u){return textureLod(pano,u,0.).rgb;}
   void main(){vec3 v=normalize(d);vec2 u=vec2(atan(v.x,-v.z)*.15915494+.5,asin(v.y)*.31830989+.5);float k=smoothstep(-.012,-.22,v.y);vec2 q=u*vec2(150.,90.);vec2 fl=vec2(.0021+.0016*(ns(q)-.5),.0016*(ns(q+40.)-.35))*k;
    float T=t/46.,a=fract(T),b=fract(T+.5);vec3 c=mix(at(u+fl*(a-.5)),at(u+fl*(b-.5)),abs(1.-2.*a));
    if(boost>0.){float y=smoothstep(.45,1.,min(c.r,c.g))*smoothstep(.75,.35,c.b);c*=1.+boost*y;}gl_FragColor=vec4(c,1.);}`});
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(400,64,32),sm);this.sky.frustumCulled=false;this.sky.renderOrder=-10;S.add(this.sky);
  sm.uniforms.boost.value=5;const cr=new THREE.WebGLCubeRenderTarget(512,{type:THREE.HalfFloatType}),cc=new THREE.CubeCamera(.1,900,cr);cc.update(R,S);const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromCubemap(cr.texture).texture;S.environmentIntensity=.74;sm.uniforms.boost.value=0;
  const sun=new THREE.DirectionalLight(0xffb090,.7);sun.position.set(1.2,1.6,-3);S.add(sun);const h=new THREE.HemisphereLight(0xb9c6ea,0x2f8f88,.7);S.add(h);
  // floor and walls
  this.rt=new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType});this.tm=new THREE.Matrix4();this.vc=new THREE.PerspectiveCamera();
  const U={pano:{value:pt},t:this.t,rt:{value:this.rt.texture},tm:{value:this.tm}};
  const fl=this.floor=new THREE.Mesh(new THREE.PlaneGeometry(X1-X0,Z1-Z0).rotateX(-Math.PI/2),tileMat(false,U));fl.position.set((X0+X1)/2,0,(Z0+Z1)/2);S.add(fl);
  const side=new THREE.MeshPhysicalMaterial({color:0x3f8c88,roughness:.25,clearcoat:1});this.slab=new THREE.Mesh(new RoundedBoxGeometry(X1-X0+.02,.3,Z1-Z0+.02,3,.012),side);this.slab.position.set((X0+X1)/2,-.1535,(Z0+Z1)/2);S.add(this.slab);
  const wm=(n,tx)=>{const m=tileMat(true,U);m.fragmentShader='const vec3 NRM='+n+';const vec3 TX='+tx+';\n'+m.fragmentShader;return m};const WH=3.6;
  const w1=new THREE.Mesh(new THREE.PlaneGeometry(4.9,WH).rotateY(Math.PI/2),wm('vec3(1.,0.,0.)','vec3(0.,0.,1.)'));w1.position.set(X0+.002,WH/2,Z1-2.45);S.add(w1);
  const w2=new THREE.Mesh(new THREE.PlaneGeometry(X1-X0,WH).rotateY(Math.PI),wm('vec3(0.,0.,-1.)','vec3(1.,0.,0.)'));w2.position.set((X0+X1)/2,WH/2,Z1-.002);S.add(w2);
  const wb=new THREE.MeshPhysicalMaterial({color:0xb9b3c4,roughness:.3,clearcoat:.8});const bx=(w,h,d,x,y,z,m,r=.006)=>{const e=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,r),m);e.position.set(x,y,z);S.add(e);return e};
  bx(.12,WH,4.92,X0-.06,WH/2,Z1-2.45,wb);bx(X1-X0+.12,WH,.12,(X0+X1)/2-.06,WH/2,Z1+.06,wb);
  const st=new THREE.MeshStandardMaterial({color:0xb9c2c8,metalness:1,roughness:.24}),dk=new THREE.MeshStandardMaterial({color:0x11161a,roughness:.5});
  bx(1.12,2.2,.05,1.45,1.1,Z1-.03,new THREE.MeshStandardMaterial({color:0xdfe3e4,roughness:.4}));bx(.48,2.08,.03,1.2,1.05,Z1-.06,st);bx(.48,2.08,.03,1.7,1.05,Z1-.06,st);bx(.07,.13,.02,2.14,1.15,Z1-.015,st);bx(.026,.026,.01,2.14,1.17,Z1-.028,new THREE.MeshBasicMaterial({color:0xffa040}));
  this.washers(S);this.tufts(S);
  // motes
  const mg=new THREE.BufferGeometry(),mp=[];for(let i=0;i<90;i++)mp.push(X0+Math.random()*4,Math.random()*2.4,Z0-1.5+Math.random()*5.5);mg.setAttribute('position',new THREE.Float32BufferAttribute(mp,3));
  this.motes=new THREE.Points(mg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:this.t},vertexShader:'uniform float t;varying float a;void main(){vec3 p=position;p.x+=sin(t*.13+position.z*5.)*.25;p.y=mod(p.y+t*.018,2.4);p.z+=cos(t*.1+position.x*4.)*.2;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(9.,9./-m.z);a=.35*smoothstep(0.,.3,p.y)*smoothstep(2.4,1.8,p.y);}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.80,.78,a*smoothstep(.5,.1,r));}'}));this.motes.frustumCulled=false;S.add(this.motes);
  this.U=U;this.side=side;this.metal=st;this.hid=[this.sky,this.floor,this.slab,this.motes];this.col=[[X0-.2,0,Z1-4.9,X0,4,Z1],[X0,0,Z1-.09,X1,4,Z1+.2],[X0,0,-.6,.01,.862,1.8]]}
 washers(S){const en=new THREE.MeshPhysicalMaterial({color:0xd3e0e2,roughness:.28,clearcoat:.9,clearcoatRoughness:.12}),pn=new THREE.MeshPhysicalMaterial({color:0xeadfda,roughness:.38,clearcoat:.4,side:THREE.DoubleSide}),ring=new THREE.MeshPhysicalMaterial({color:0xc9d8d4,roughness:.16,clearcoat:1,clearcoatRoughness:.04,side:THREE.DoubleSide}),rub=new THREE.MeshStandardMaterial({color:0x50585c,roughness:.6,side:THREE.DoubleSide}),dark=new THREE.MeshStandardMaterial({color:0x0c0e11,roughness:.5}),chr=new THREE.MeshStandardMaterial({color:0xd4dade,metalness:1,roughness:.14,side:THREE.DoubleSide}),
  glass=new THREE.MeshPhysicalMaterial({color:0x9fb4b8,transparent:true,opacity:.30,roughness:.03,clearcoat:1,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.6}),gdark=new THREE.MeshPhysicalMaterial({color:0x050607,transparent:true,opacity:.86,roughness:.04,clearcoat:1,envMapIntensity:1.5,depthWrite:false});
  for(const m of[en,pn,ring])m.onBeforeCompile=s=>{s.vertexShader='varying float wy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwy=(modelMatrix*vec4(position,1.)).y;');s.fragmentShader='varying float wy;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=mix(vec3(.34,.50,.58),vec3(.92,.97,.96),smoothstep(-.02,.72,wy));\n#include <opaque_fragment>')};
  const dc=document.createElement('canvas');dc.width=dc.height=256;{const c=dc.getContext('2d');c.fillStyle='#8d959b';c.fillRect(0,0,256,256);c.fillStyle='#14181b';for(let i=0;i<8;i++)for(let j=0;j<8;j++){c.beginPath();c.arc(i*32+(j%2?16:0)+8,j*32+16,5,0,7);c.fill()}}const dt=new THREE.CanvasTexture(dc);dt.colorSpace=THREE.SRGBColorSpace;dt.wrapS=dt.wrapT=THREE.RepeatWrapping;dt.repeat.set(6,2);const drum=new THREE.MeshStandardMaterial({map:dt,metalness:.75,roughness:.32,side:THREE.DoubleSide});
  const lathe=(pts,m,seg=96)=>{const e=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,x])=>new THREE.Vector2(r,x)),seg),m);e.rotation.z=-Math.PI/2;return e}; // axis -> +x
  const RO=.243,CY=.505;
  const panel=(k)=>{const c=document.createElement('canvas');c.width=1536;c.height=352;const g=c.getContext('2d');g.fillStyle='#efe6e4';g.fillRect(0,0,1536,352);const L=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)};g.textBaseline='middle';
    L(0,14,1536,3,'#c9a7a2');L(0,318,1536,3,'#b9a19d');g.fillStyle='#5a2f34';g.font='600 46px Bahnschrift,Arial';g.fillText('Liminal',70,86);g.font='24px Bahnschrift,Arial';g.fillText(k%2?'Cloud 1200':'Wolke 7',72,130);
    g.strokeStyle='#a99a98';g.lineWidth=4;g.strokeRect(56,168,400,124);if(k%2==0){L(80,196,96,66,'#f2c51e');L(96,212,60,8,'#7a5a10');L(96,230,44,8,'#7a5a10')}
    const dial=(x,y,n)=>{g.font='17px Arial';for(let i=0;i<n;i++){const a=-2.5+i*5/(n-1),r=118;g.fillStyle=i%4==0?'#c0492f':'#6c5a5a';g.save();g.translate(x+Math.sin(a)*r,y-Math.cos(a)*r);g.fillRect(-9,-2,18,4);g.restore()}};dial(720,176,15);dial(1290,176,11);
    if(k%2){L(900,70,130,110,'#0b0d10');g.fillStyle='#ff8a2a';g.font='700 62px Consolas,monospace';g.fillText('0:42',902,128)}else{L(900,84,110,74,'#e0921e');L(908,92,94,58,'#f9c640')}
    const led=['#f6b21c','#e4472b','#f6b21c','#57b36a','#e4472b'];for(let i=0;i<5;i++){L(1050+i*24,84,15,30,led[i]);L(1050+i*24,130,15,8,'#7c6b6a')}for(let i=0;i<4;i++){g.fillStyle='#d8cdca';g.beginPath();g.roundRect(890+i*62,212,48,34,8);g.fill();g.strokeStyle='#a89a97';g.lineWidth=2;g.stroke();L(898+i*62,262,32,4,'#7c6b6a')}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t};
  const mk=(z,k,open)=>{const G=new THREE.Group();G.position.set(0,0,z);S.add(G);(this.wash??=[]).push(G);const add=(o,x=0,y=0,zz=0)=>{o.position.set(x,y,zz);G.add(o);return o},rb=(w,h,d,r,m)=>new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,r),m);
    // body shell with a real round opening
    const s=new THREE.Shape();const a=.294,y0=.012,y1=.700;s.moveTo(-a,y0);s.lineTo(a,y0);s.lineTo(a,y1);s.lineTo(-a,y1);s.closePath();const ho=new THREE.Path();ho.absarc(0,CY-.03,.180,0,Math.PI*2,true);s.holes.push(ho);
    const fg=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:3,curveSegments:72});fg.rotateY(Math.PI/2);add(new THREE.Mesh(fg,en),-.016,0,0);
    for(const q of[-1,1])add(rb(.575,.79,.012,.004,en),-.30,.41,q*.291);add(rb(.012,.8,.59,.004,en),-.59,.41,0);add(rb(.6,.03,.597,.010,en),-.302,.835,0);add(rb(.57,.02,.57,.004,dark),-.3,.02,0);
    const pg=rb(.030,.118,.596,.010,pn);add(pg,-.012,.760,0);const pa=new THREE.Mesh(new THREE.PlaneGeometry(.572,.108),new THREE.MeshPhysicalMaterial({map:panel(k),roughness:.34,clearcoat:.5,emissive:0xffffff,emissiveMap:panel(k),emissiveIntensity:.10}));pa.rotation.y=Math.PI/2;add(pa,.0038,.760,0);
    const PX=u=>.286-u/1536*.572; // panel canvas x -> local z (viewer looks along -x, far side is right)
    for(const[u,rr]of[[720,.031],[1290,.030]]){const kn=new THREE.Group();const b=lathe([[0,.030],[rr*.72,.030],[rr*.84,.028],[rr*.9,.024],[rr,.004],[rr*1.1,.001],[rr*1.12,-.001]],pn,40);kn.add(b);const gr=rb(.012,rr*1.75,.011,.004,pn);gr.position.x=.032;gr.rotation.x=k*1.3+u;kn.add(gr);const mkr=rb(.002,rr*.6,.003,.0008,dark);mkr.position.set(.0385,Math.cos(gr.rotation.x)*rr*.45,Math.sin(gr.rotation.x)*rr*.45);mkr.rotation.x=gr.rotation.x;kn.add(mkr);add(kn,.004,.763,PX(u))}
    add(rb(.007,.030,.115,.003,pn),.004,.748,PX(270));add(rb(.004,.0022,.59,.001,rub),.0035,.112,0);add(rb(.004,.0022,.59,.001,rub),.0025,.7005,0);
    // drum + gasket
    const dr=lathe([[.172,.0],[.188,-.03],[.205,-.05],[.205,-.42]],drum);add(dr,-.01,CY-.03,0);const bk=new THREE.Mesh(new THREE.CircleGeometry(.206,48),drum);bk.rotation.y=Math.PI/2;add(bk,-.43,CY-.03,0);for(let i=0;i<3;i++){const p=rb(.34,.05,.03,.012,chr);const an=i*2.094+k;p.rotation.x=-an;add(p,-.25,CY-.03+Math.cos(an)*.185,Math.sin(an)*.185)}
    add(lathe([[.176,.006],[.170,.012],[.160,.008],[.156,-.006],[.162,-.03],[.176,-.045]],rub),0,CY-.03,0);
    // door: glossy ring, bowl glass, catch
    const D=new THREE.Group();const prof=[[.152,.018],[.158,.030],[.172,.037],[.196,.037],[.214,.030],[RO,.016],[RO+.002,.004],[RO-.004,-.004],[.200,-.006],[.160,-.004],[.152,.004],[.152,.018]];D.add(lathe(prof,ring,128));D.add(lathe([[.155,.026],[.160,.034],[.153,.037]],chr));
    const bowl=[[0,-.088],[.05,-.086],[.09,-.078],[.120,-.060],[.140,-.034],[.150,-.004],[.153,.018]];D.add(lathe(bowl,open?glass:gdark));if(!open){D.add(lathe([[0,.030],[.06,.029],[.11,.026],[.152,.020]],gdark))}else D.add(lathe([[0,.026],[.08,.025],[.152,.020]],glass));
    D.add(lathe([[.128,-.05],[.131,-.052],[.133,-.047]],chr));
    const slot=rb(.012,.095,.020,.004,dark);slot.position.set(.036,.0,-.196);D.add(slot);const cat=rb(.05,.014,.018,.004,chr);cat.position.set(-.02,0,-RO+.012);if(open)D.add(cat);
    const hz=RO-.012;if(!open)add(D,.008,CY-.03,0);else{const P=new THREE.Group();D.position.set(.0,0,-hz);P.add(D);P.rotation.y=-.34;add(P,.024,CY-.03,hz);for(const y of[-.06,.06])add(rb(.03,.035,.018,.005,dark),.008,CY-.03+y,hz+.012);this.doorP=P}
    this.src=this.src||new THREE.Vector3();if(open)this.src.set(-.12,CY,z)};
  mk(.301,1,false);mk(-.301,0,true);mk(.903,2,false);mk(1.505,3,false)}
 tufts(S){this.puffs=[];let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const add=(x,z,L,H,D,small,wh=0,y=0)=>{const R=H*(small?.50:.60),b=[];const n=small?4:8;for(let i=0;i<8;i++){if(i>=n){b.push(new THREE.Vector4(0,0,0,0));continue}const u=n>1?(i/(n-1)-.5):0,env=1-Math.pow(Math.abs(u)*1.7,2.2)*.62;const r=i==0?R:R*(small?.5+rnd()*.5:(.52+rnd()*.42)*Math.max(.45,env));const px=i==0?-.06*L:u*(L*(small?1.25:1.)-1.7*r);b.push(new THREE.Vector4(px,(small?0:-H*.30)+(rnd()*.36)*H*env*(small?.7:.8),(rnd()-.5)*(D-1.2*r)*.8,r))}
   const c0=new THREE.Vector3(x,y+H*.5,z),hf=new THREE.Vector3(L*(small?.95:.62),H*(small?1.0:.68),D*(small?.9:.66));if(!small)hf.y=H*.5+.0;c0.y=y+hf.y;for(const q of b)if(q.w&&!small)q.y+=H*.02;
   const m=new THREE.Mesh(new THREE.BoxGeometry(hf.x*2,hf.y*2,hf.z*2),puffMat({n3:{value:this.n3},bl:{value:b},c0:{value:c0},hf:{value:hf},t:this.t,sd:{value:rnd()*9},ns:{value:small?1.0:1.9},wh:{value:wh},pl:{value:new THREE.Vector3()}},small));m.position.copy(c0);S.add(m);this.puffs.push({m,c0,h:c0.clone(),v:new THREE.Vector3(),hf,small,ph:rnd()*6})};
  add(.20,-1.52,.74,.335,.42,false,1);add(1.36,-1.60,.80,.36,.44,false,1);add(2.18,-1.35,.66,.30,.5,false,.6);add(2.45,-.2,.44,.27,.75,false,.4);add(2.4,1.5,.5,.34,.8,false,.4);add(-.30,-1.45,.5,.24,.4,false,.3);
  for(const[x,z,l,h]of[[.17,-.62,.24,.13],[.10,-.88,.22,.12],[.30,-1.0,.13,.07],[.42,-.86,.14,.08],[.55,-.74,.17,.09],[.62,-.70,.13,.07],[.96,-.13,.25,.115],[.78,-1.05,.11,.06],[.66,-.96,.10,.05],[.22,.30,.12,.07],[.42,.12,.11,.06],[.62,-.02,.10,.055],[.95,.42,.13,.075],[.86,.62,.13,.07],[1.02,.26,.12,.06],[1.16,.10,.13,.06],[1.2,.55,.12,.06],[.60,.72,.10,.055],[1.7,-.4,.2,.1],[1.9,.8,.2,.1],[1.5,1.9,.18,.09],[.4,1.5,.14,.07]])add(x,z,l,h,h*1.7,true)}
 resize(w,h){this.rt.setSize(Math.max(2,w*.36|0),Math.max(2,h*.36|0))}
 audio(ac){if(this.au||!this.song)return;const a=this.au={};a.out=ac.createGain();a.out.gain.value=0;a.out.connect(ac.destination);a.pan=new PannerNode(ac,{panningModel:'HRTF',distanceModel:'inverse',refDistance:.9,rolloffFactor:.9,positionX:this.src.x,positionY:this.src.y,positionZ:this.src.z});
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3400;const len=ac.sampleRate*4|0,ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<len;i++){const q=i/len;l+=((Math.random()*2-1)-l)*(.55-.45*q);d[i]=l*Math.pow(1-q,2.6)}}
  const cv=ac.createConvolver();cv.buffer=ir;const wet=ac.createGain();wet.gain.value=.55;const dry=ac.createGain();dry.gain.value=.85;lp.connect(a.pan).connect(dry).connect(a.out);lp.connect(cv).connect(wet).connect(a.out);
  const b=atob(this.song.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);ac.decodeAudioData(u.buffer).then(buf=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.connect(lp);s.start();a.src=s;a.ready=true}).catch(e=>console.error('audio',e))}
 volume(ac,v,k=1.2){this.au?.out.gain.setTargetAtTime(v,ac.currentTime,k)}
 update(dt,t,cam,P,ac,walking){this.t.value=t;for(const p of this.puffs){const o=p.c0;if(walking){const dx=o.x-P.pos.x,dz=o.z-P.pos.z,l=Math.hypot(dx,dz),rr=.34+p.hf.x*.7;if(l<rr&&P.pos.y<.4){const f=(rr-l)*(p.small?9:3)*dt;p.v.x+=dx/(l+.01)*f+P.vel.x*dt*(p.small?1.2:.25);p.v.z+=dz/(l+.01)*f+P.vel.z*dt*(p.small?1.2:.25)}}
   p.v.x+=(p.h.x-o.x)*dt*.22;p.v.z+=(p.h.z-o.z)*dt*.22;p.v.multiplyScalar(1-1.5*dt);o.x=Math.min(X1+.1,Math.max(X0+.7,o.x+p.v.x*dt+(p.small?Math.sin(t*.23+p.ph)*.00012:0)));o.z=Math.min(Z1-.2,Math.max(Z0-.02,o.z+p.v.z*dt));if(p.h.x<X0+.7)o.x=p.h.x;p.m.position.copy(o);
   const c=cam.position,ins=Math.abs(c.x-o.x)<p.hf.x+.08&&Math.abs(c.y-o.y)<p.hf.y+.08&&Math.abs(c.z-o.z)<p.hf.z+.08;p.m.material.side=ins?THREE.BackSide:THREE.FrontSide;p.m.material.depthTest=!ins}
  if(this.doorP)this.doorP.rotation.y=-.34-(this.open||0)*1.5+Math.sin(t*.35)*.012;
  if(ac){const l=ac.listener,f=cam.getWorldDirection(new THREE.Vector3()),c=cam.position;if(l.positionX){l.positionX.value=c.x;l.positionY.value=c.y;l.positionZ.value=c.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z;l.upY.value=1;l.upZ.value=0}else{l.setPosition(c.x,c.y,c.z);l.setOrientation(f.x,f.y,f.z,0,1,0)}}}
 // mirror pass for the wet floor: everything except sky, floor
 mirror(cam){const v=this.vc,R=this.R;cam.updateMatrixWorld();const e=new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);if(e.y<=.01)return;const f=cam.getWorldDirection(new THREE.Vector3()),up=new THREE.Vector3(0,1,0).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()));
  v.position.set(e.x,-e.y,e.z);v.up.set(up.x,-up.y,up.z).negate();const tg=new THREE.Vector3(e.x+f.x,-(e.y+f.y),e.z+f.z);v.up.set(-up.x,up.y,-up.z);v.lookAt(tg);v.projectionMatrix.copy(cam.projectionMatrix);v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);v.updateMatrixWorld();
  this.tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  const hid=this.hid;hid.forEach(o=>o.visible=false);this.puffs.forEach(p=>{if(p.small)p.m.visible=false});const old=R.getRenderTarget(),oc=R.getClearAlpha();R.setRenderTarget(this.rt);R.setClearAlpha(0);R.clear();R.render(this.scene,v);R.setRenderTarget(old);R.setClearAlpha(oc);hid.forEach(o=>o.visible=true);this.puffs.forEach(p=>p.m.visible=true)}
}
export const BOUNDS={X0,X1,Z0,Z1};
