export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform vec3 uSun; uniform vec3 uEye; uniform mat4 uShadowM; uniform sampler2DShadow uShadow; uniform sampler2D uNoise; uniform sampler2D uHeight;
float shadowAt(vec3 p){ vec4 q=uShadowM*vec4(p,1.); vec3 c=q.xyz/q.w*.5+.5; if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return 1.; return texture(uShadow,vec3(c.xy,c.z-.0006)); }
float shadowSoft(vec3 p){ vec4 q=uShadowM*vec4(p,1.); vec3 c=q.xyz/q.w*.5+.5; if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return 1.; float s=0.; for(int i=0;i<4;i++) s+=texture(uShadow,vec3(c.xy+vec2(i&1,i>>1)*.0004-.0002,c.z-.0006)); return s*.25; }
uniform vec4 uHutP; float hutDark(vec2 p){ p-=uHutP.xy; vec2 l=vec2(p.x*uHutP.z+p.y*uHutP.w,p.x*-uHutP.w+p.y*uHutP.z); return l.y<0.&&l.y>-19.&&abs(l.x)<2.75?.5*exp(l.y*.42):1.; }
uniform vec4 uPeer[7]; uniform int uPeers;
// other players' shadows: distance from the sun ray to a standing capsule (xyz = feet, w = 1 if used)
float peerShadow(vec3 p){ float s=1.; for(int i=0;i<uPeers;i++){ vec3 q=p-uPeer[i].xyz; vec2 h=normalize(uSun.xz); float along=-dot(q.xz,h), side=dot(q.xz,vec2(-h.y,h.x)); float y=q.y+along*uSun.y/length(uSun.xz); if(along<-.25)continue; float w=mix(.10,.21,smoothstep(.1,1.0,y))*(1.-.45*smoothstep(1.42,1.5,y)); s=min(s,1.-smoothstep(w+.05,w-.03,abs(side))*smoothstep(1.80,1.70,y)*smoothstep(-.12,.02,y)); } return s; }
vec3 lin(vec3 c){return pow(c/255.,vec3(2.2));} vec3 disp(vec3 c){return pow(max(c,0.),vec3(1./2.2));}
float dirt(vec2 p){ float n=texture(uNoise,p/7.).r; float d=length((p-vec2(-9.1,19.1))*mat2(.9,.42,-.55,1.2)); float f=texture(uNoise,p/2.3).g; float a=smoothstep(2.5,1.4,d+(n-.5)*3.+(f-.5)*4.); float b=smoothstep(.86,.89,texture(uNoise,p/19.+.37).g*.55+f*.45); return clamp(a+b,0.,1.); }
vec3 meadow(vec2 p){ float n=texture(uNoise,p/170.).r, m=texture(uNoise,p/47.+.5).g; return mix(lin(vec3(123.,146.,4.)),lin(vec3(100.,139.,3.)),smoothstep(.35,.95,n*.6+m*.4)); }
`;
export const TERRAIN_V = COMMON + `out vec3 vP; out vec3 vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const TERRAIN_F = COMMON + `in vec3 vP; in vec3 vN; out vec4 o; void main(){ float d=distance(vP,uEye); vec3 c=meadow(vP.xz); vec3 n=normalize(vN);
 float l=max(dot(n,uSun),0.)/uSun.y; c*=mix(.45,1.,l);
 float near=1.-smoothstep(24.,62.,d); float g=texture(uNoise,vP.xz/1.7).b; c=mix(c,c*(.50+.6*g),near);
 c=mix(c,lin(vec3(112.,78.,42.))*(.75+.5*g),dirt(vP.xz)*near);
 float s=(d<120.?shadowSoft(vP):1.)*peerShadow(vP); c*=mix(vec3(.035,.06,.07)*hutDark(vP.xz),vec3(1.),s);
 float f=1.-exp(-max(d-330.,0.)/1100.); c=mix(c,lin(vec3(140.,178.,184.)),f*.9);
 o=vec4(disp(c),1.); }`;
export const GRASS_V = COMMON + `
in vec4 aA; in vec4 aB; in vec2 aTile; // aA: xz in tile, rank, kind | aB: corner xy, random, random2
uniform float uTime; uniform vec4 uLod; out vec3 vC;
const float R=68.;
void main(){
 float th=fract(sin(dot(aTile,vec2(12.9898,78.233)))*43758.5453); int rot=int(th*4.);
 vec2 q=aA.xy-2.; if(rot==1)q=vec2(-q.y,q.x); else if(rot==2)q=-q; else if(rot==3)q=vec2(q.y,-q.x);
 vec2 p=aTile+q+2.; float d=distance(p,uEye.xz);
 float dens=clamp(1./(1.+pow(d/9.,1.7)),.0,1.); float fade=smoothstep(R,R*.5,d+aB.z*14.);
 float k=smoothstep(dens,dens*.8,aA.z)*fade; float dm=dirt(p);
 vec3 n1=texture(uNoise,p/31.).rgb; vec3 n2=texture(uNoise,p/9.+.2).rgb; int kind=int(aA.w+.5);
 float clover=smoothstep(.47,.6,n2.g*.6+n1.r*.4), patchF=smoothstep(.5,.63,n1.b*.55+n2.r*.45);
vec3 n3=texture(uNoise,p/3.1+.6).rgb; float clump=smoothstep(.60,.74,n3.r*.55+n3.g*.45);
 if(kind==0) k*=1.-.65*clover; else if(kind==1) k*=clover*.75+.25; else if(kind==2) k*=step(aB.w,clump*(.45+.55*patchF)+.04*patchF); else k*=step(aB.w,.35*smoothstep(.62,.7,n2.b));
 k*=1.-dm*step(.15,aB.z);
 if(k<.02){gl_Position=vec4(2.,2.,2.,0.);vC=vec3(0.);return;}
 float h=texture(uHeight,p/512.+.5).r; float grow=min(1./sqrt(max(dens,.02)),4.); vec3 P=vec3(p.x,h,p.y);
 float a=aB.z*6.2831+th*6.28; vec2 dir=vec2(cos(a),sin(a)); vec3 cR=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 L; float t=aB.y; vec3 c; vec3 base=meadow(p); float gray=smoothstep(.35,.75,n1.g*.5+n3.b*.5);
 float wind=sin(uTime*1.7+p.x*.35+p.y*.22+aB.w*2.)*.5+sin(uTime*3.1+p.x*.9)*.2;
 if(kind==0){ float H=(.04+.09*aB.w*aB.w*aB.w+.04*n1.g); L=vec3(cR.x,0.,cR.z)*aB.x*(.006+.006*aB.z)*grow; L.xz+=dir*t*t*H*.9; L.y=t*H; L.xz+=vec2(.05,.03)*wind*t*H*3.;
   float pale=step(.80-.2*gray,fract(aB.w*7.31)); c=mix(base*.16,mix(base*1.2,lin(vec3(214.,216.,186.)),pale*.85),t); c*=.70+.95*fract(aB.z*9.7); }
 else if(kind==1){ float s=(.013+.017*aB.w)*sqrt(grow); vec3 u=normalize(vec3(dir.x,.5*(aB.w-.5),dir.y)), v=normalize(vec3(-dir.y,.9*(fract(aB.w*5.3)-.4),dir.x)); L=(u*aB.x+v*(t*2.-1.))*s; L.y+=.03+.10*fract(aB.w*3.7);
   float y=smoothstep(.60,.75,n2.r); c=mix(lin(vec3(112.,142.,14.)),lin(vec3(178.,180.,22.)),y*step(.4,aB.w)); c*=.34+1.2*fract(aB.z*7.9); c=mix(c,vec3(.62,.62,.58),step(.80-.22*gray,fract(aB.w*11.3))*mix(.22,.75,smoothstep(5.,16.,d))); }
 else { float s=(kind==2?.021:.019)*(.6+.6*aB.z)*sqrt(grow); vec3 cU=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); L=(cR*aB.x+cU*(t*2.-1.))*s; L.y+=.12+.08*aB.w; L.xz+=vec2(.02,.012)*wind;
   c=kind==2?mix(lin(vec3(222.,216.,230.)),lin(vec3(238.,178.,214.)),smoothstep(.4,.8,fract(aB.z*3.3)*.5+n1.g*.6)*smoothstep(26.,6.,d)):lin(vec3(222.,170.,40.)); c*=.55+.5*t; }
 P+=L*k; float s=shadowAt(P+vec3(0.,.04,0.))*peerShadow(P); c*=mix(vec3(.03,.055,.06)*hutDark(p),vec3(1.),s);
 vC=mix(c,base,smoothstep(.35,.95,d/R)*.75); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
export const GRASS_F = COMMON + `in vec3 vC; out vec4 o; void main(){ o=vec4(disp(vC),1.); }`;
export const SUIT_V = COMMON + `#include <skinning_pars_vertex>
out vec3 vP; out vec3 vN; out vec3 vL; out vec3 vLN; out vec2 vU; void main(){ mat4 b=bindMatrixInverse*(getBoneMatrix(skinIndex.x)*skinWeight.x+getBoneMatrix(skinIndex.y)*skinWeight.y+getBoneMatrix(skinIndex.z)*skinWeight.z+getBoneMatrix(skinIndex.w)*skinWeight.w)*bindMatrix; vL=position; vLN=normal; vU=uv; vP=(modelMatrix*b*vec4(position,1.)).xyz; vN=mat3(modelMatrix)*mat3(b)*normal; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const SOLID_V = COMMON + `out vec3 vP; out vec3 vN; out vec3 vL; out vec3 vLN; void main(){ vL=position; vLN=normal; vP=(modelMatrix*vec4(position,1.)).xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const SOLID_F = COMMON + `in vec3 vP; in vec3 vN; in vec3 vL; in vec3 vLN; out vec4 o; uniform float uHut; uniform vec3 uTint;
#ifdef SUIT
in vec2 vU; uniform sampler2D uMap; uniform float uPbr;
#endif
float edge(vec3 a,vec3 b,vec3 n){ a=normalize(a);b=normalize(b); vec3 c=cross(a,b); float l=length(c); if(l<1e-5)return 0.; return dot(n,c/l)*acos(clamp(dot(a,b),-.99999,.99999)); }
// Lambert's exact form factor of a horizontal strip of the doorway seen from p
float strip(vec3 p,vec3 n,float y0,float y1){ if(y1<=y0)return 0.; float x=1.7; vec3 a=vec3(-x,y0,0.)-p,b=vec3(x,y0,0.)-p,c=vec3(x,y1,0.)-p,d=vec3(-x,y1,0.)-p; return abs(edge(a,b,n)+edge(b,c,n)+edge(c,d,n)+edge(d,a,n))/6.2832; }
void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing&&uHut<.5)n=-n; vec3 c; vec2 sh=normalize(uSun.xz);
 bool inside=uHut>.5&&vL.z<-.002&&abs(vL.x)<1.702&&vL.y<3.902;
 if(inside){ float sky=strip(vL,vLN,max(vL.y,0.),3.9), gr=strip(vL,vLN,0.,min(vL.y,3.9)); float z=-vL.z;
  float fo=exp(-max(z-1.5,0.)/4.6); c=(sky*vec3(.28,.44,.48)+gr*vec3(.21,.36,.115)*(1.+max(-vLN.y,0.)*.8))*fo+vec3(.0006,.0050,.0005)+vec3(.022,.046,.030)*exp(-z/2.9); c=mix(c,vec3(.735,.70,.635),shadowSoft(vP+n*.05)*smoothstep(.02,.2,dot(n,uSun))); }
 else { float s=shadowSoft(vP+n*.05); if(uHut>-.5)s*=peerShadow(vP); float t=smoothstep(-1.05,.25,dot(n.xz,sh)); vec3 amb=mix(vec3(.125,.195,.215),vec3(.415,.435,.405),t); amb=mix(amb,vec3(.5,.56,.62),max(n.y,0.)); amb=mix(amb,vec3(.16,.21,.10),max(-n.y,0.)*.8);
  float nl=max(dot(n,uSun),0.); vec3 lit=vec3(.735,.700,.635)*(.62+.38*smoothstep(.0,.5,nl)); c=mix(amb,lit,s*smoothstep(.11,.3,nl)); }
 if(uHut<-.5){
#ifdef SUIT
  float hd=mix(1.,.12,1.-hutDark(vP.xz)); vec3 V=normalize(uEye-vP), Rf=reflect(-V,n);
#ifdef VISOR
  float fr=.05+.6*pow(1.-max(dot(n,V),0.),4.); c=c*.02+hd*fr*mix(vec3(.05,.08,.03),vec3(.45,.58,.70),smoothstep(-.1,.25,Rf.y));
#else
  c*=pow(texture(uMap,vU).rgb,vec3(2.2))*1.45*hd; c+=vec3(.10,.095,.085)*hd*pow(max(dot(Rf,uSun),0.),14.)*shadowSoft(vP+n*.05);
#endif
#else
  c*=uTint*1.45*mix(1.,.12,1.-hutDark(vP.xz));
#endif
 } c*=.985+.03*texture(uNoise,vP.xy*.37+vP.z*.21).b; o=vec4(disp(c),1.);
#ifdef SUIT
 if(uPbr>.5)o.rgb=c*(uPbr>1.5&&vP.z<-1.5?.62:.95);
#endif
 }`;
// levels 3 and 4 are lit in linear light: contact shading from depth, highlight roll-off, gamma
export const TONE_F = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT,uD; uniform mat4 uIVP; uniform vec4 uP; uniform vec3 uEye; vec3 at(vec2 u){ vec4 p=uIVP*vec4(u*2.-1.,texture(uD,u).r*2.-1.,1.); return p.xyz/p.w; }
void main(){ vec3 c=max(texture(uT,vUv).rgb,0.); float z=texture(uD,vUv).r; if(z<1.){ vec3 p=at(vUv); float d=distance(p,uEye); vec2 px=1./vec2(textureSize(uD,0)); vec3 l=p-at(vUv-vec2(px.x,0.)),r=at(vUv+vec2(px.x,0.))-p,b=p-at(vUv-vec2(0.,px.y)),t=at(vUv+vec2(0.,px.y))-p; vec3 n=normalize(cross(dot(l,l)<dot(r,r)?l:r,dot(b,b)<dot(t,t)?b:t));
  float R=uP.y, s=min(R/d*uP.w,.22), j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, a=0.; vec2 asp=vec2(px.x/px.y,1.); for(int i=0;i<12;i++){ float k=(float(i)+.5)/12., g=j+float(i)*2.39996; vec3 v=at(vUv+vec2(cos(g),sin(g))*asp*s*k)-p; float q=dot(v,v); a+=max(dot(v,n)/sqrt(q+1e-6)-.12,0.)*smoothstep(R*R,0.,q); } c*=mix(vec3(1.),vec3(.03,.06,.08)+.0,clamp(a/12.*uP.z,0.,.85)); }
 vec3 k=vec3(uP.x); c=mix(c,k+(1.-k)*(1.-exp(-(c-k)/(1.-k))),step(k,c)); c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.06),0.); o=vec4(pow(c,vec3(1./2.2)),1.); }`;
export const BOARD_F = COMMON + `in vec3 vP; in vec3 vN; in vec3 vL; in vec3 vLN; out vec4 o; uniform sampler2D uMap; void main(){ vec3 c=pow(texture(uMap,vL.xy/vec2(1.3,.86)+.5).rgb,vec3(2.2)); o=vec4(disp(c*.95),1.); }`;
export const WATER_F = COMMON + `in vec3 vP; in vec3 vN; in vec3 vL; in vec3 vLN; out vec4 o; uniform float uTime; void main(){ vec2 q=vP.xz; vec2 w=texture(uNoise,q*.09+uTime*.012).rg+texture(uNoise,q*.13-uTime*.016).gr-1.; vec3 n=normalize(vec3(w.x*.10,1.,w.y*.10)), V=normalize(uEye-vP), r=reflect(-V,n); vec2 t=abs(fract((vL.xz-V.xz/max(V.y,.2)*.5+w*.05)/.3)-.5); float g=smoothstep(.46,.49,max(t.x,t.y)); vec3 c=mix(vec3(.05,.36,.38),vec3(.10,.50,.50),g); c+=.10*smoothstep(.02,.0,abs(w.x+w.y*.6)); c*=mix(.42,1.,shadowSoft(vP)*peerShadow(vP)); float f=.03+.97*pow(1.-max(dot(V,n),0.),5.); c=mix(c,vec3(.36,.50,.68),f)+vec3(1.,.95,.85)*pow(max(dot(r,uSun),0.),400.)*2.; o=vec4(disp(c),1.); }`;
export const GLOW_F = COMMON + `in vec3 vP; in vec3 vN; in vec3 vL; in vec3 vLN; out vec4 o; uniform vec3 uC; void main(){ o=vec4(disp(uC),1.); }`;
export const SCREEN_F = COMMON + `uniform float uOn; in vec3 vP; in vec3 vN; in vec3 vL; in vec3 vLN; out vec4 o; uniform float uTime; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} void main(){ vec2 e=(vL.xy-vec2(-.05,.34))/vec2(.31,.24); float n=h(floor(vL.xy*vec2(110.,150.))+floor(uTime*24.)*.713); float b=.75+.35*smoothstep(.3,.0,abs(fract(vL.y*1.6+uTime*.35)-.5)); float m=smoothstep(1.,.93,max(abs(e.x),abs(e.y))); vec3 sc=vec3(.66,.76,.88)*(.25+.75*n)*b; if(uOn>.5){ vec2 q=e; float k=0.; for(int i=0;i<5;i++){ float f=float(i); k=max(k,smoothstep(.42,.30,length((q-vec2(fract(f*.37+uTime*.05)*2.6-1.3,-.35+.25*sin(f*2.4)))*vec2(.8,1.5)))); } sc=mix(mix(vec3(.45,.65,1.),vec3(.12,.36,.95),e.y*.5+.5),vec3(1.,.93,.97),k)*(.92+.08*n); float ar=min(smoothstep(.05,.0,abs(q.x)-.10)*step(-.6,q.y)*step(q.y,.2),1.)+step(abs(q.x),(.72-q.y)*.8)*step(.2,q.y)*step(q.y,.72); sc=mix(sc,vec3(1.,.9,.35),clamp(ar,0.,1.)*step(.5,fract(uTime*1.2))); } o=vec4(sc*m,1.); }`;
export const SKY_BAKE_F = `precision highp float; in vec2 vUv; out vec4 o; uniform vec3 uSun; uniform vec3 uW[7]; uniform sampler2D uNoise;
float fbm(vec2 p){float s=0.,a=.5; for(int i=0;i<5;i++){s+=a*texture(uNoise,p).r;p=p*2.03+.17;a*=.5;}return s;}
float cloud(vec3 d,float az,float el,vec2 sz){ float a=atan(d.x,-d.z)-az; a=mod(a+3.14159,6.28318)-3.14159; vec2 q=vec2(a,asin(d.y)-el)/sz; float n=fbm(vec2(a*3.,d.y*9.)+az); return smoothstep(1.,.25,length(q)+(n-.5)*1.7); }
void main(){ float az=(vUv.x-.5)*6.2831853, el=(vUv.y-.5)*3.1415927; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); float s=max(sin(el),0.), a=acos(clamp(dot(d,uSun),-1.,1.)); s=min(s,1.05);
 vec3 c=uW[0]+uW[1]*s+uW[2]*s*s+uW[3]*exp(-s*8.)+uW[4]*exp(-a*2.)+uW[5]*exp(-a*6.)+uW[6]*dot(d,uSun);
 vec2 p=d.xz/(d.y+.22); p=mat2(.8,.6,-.6,.8)*p; float w=fbm(p*vec2(.05,.24)+fbm(p*.07)*.35); w=smoothstep(.45,.85,w)*smoothstep(.02,.3,s); c=mix(c,vec3(190.,204.,220.),w*.16);
 c=mix(c,vec3(218.,224.,234.),.8*cloud(d,2.98,.40,vec2(.05,.012)));
 o=vec4(c/255.,1.); }`;
export const SKY_V = `out vec3 vD; uniform mat4 uIVP; void main(){ vec4 a=uIVP*vec4(position.xy,1.,1.), b=uIVP*vec4(position.xy,-1.,1.); vD=a.xyz/a.w-b.xyz/b.w; gl_Position=vec4(position.xy,1.,1.); }`;
export const SKY_F = `precision highp float; in vec3 vD; out vec4 o; uniform sampler2D uSky,uNoise; uniform float uCloud,uBand; void main(){ vec3 d=normalize(vD); float cl=0.; if(uCloud>.01){ vec2 q=vec2(atan(d.x,-d.z)+1.37,asin(d.y)-.225)/vec2(.045,.012); if(dot(q,q)<6.){ float n=texture(uNoise,d.xy*2.3).r*.6+texture(uNoise,d.zy*5.1).g*.4; cl=uCloud*.6*smoothstep(1.,.2,length(q)+(n-.5)*3.2); } } float el=asin(d.y); vec2 u=vec2(atan(d.x,-d.z)/6.2831853+.5,uBand>.5?clamp((el+.1745329)/1.5707963,.002,.998):el/3.1415927+.5); o=vec4(mix(textureLod(uSky,u,0.).rgb,vec3(.80,.835,.88),cl),1.); }`;
export const QUAD_V = `out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
// 1) lens: barrel distortion, motion blur, sun glare and flare. Runs at the 480-line tape resolution.
export const LENS_F = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT,uD; uniform vec2 uRes; uniform float uAsp,uK,uFoc,uWide,uShutter,uSunVis,uTime; uniform vec2 uSunS; uniform mat4 uReproj; uniform vec2 uHalf;
vec2 undist(vec2 p){ vec2 a=p; for(int i=0;i<4;i++)a=p/(1.+uK*dot(a,a)); return a; }
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float penta(vec2 p,float r){ float d=-1e9; for(int i=0;i<5;i++){float a=1.5708+3.14159+float(i)*1.25664; d=max(d,dot(p,vec2(cos(a),sin(a))));} return d-r*.809; }
vec3 flare(vec2 p){ // everything in 1080p pixels, origin at screen centre
 vec2 S=uSunS; vec2 q=p-S; float r=length(q), sl=length(S); vec3 c=vec3(0.); vec2 ax=sl>1.?-S/sl:vec2(0.,-1.); vec2 pe=vec2(-ax.y,ax.x);
 float an=atan(q.y,q.x); float ray=.5+.5*sin(an*9.+1.)*sin(an*5.+.4)+.35*sin(an*17.);
 c+=vec3(1.7,1.55,1.3)*exp(-r*r/(52.*52.)); c+=vec3(.95,.76,.46)*exp(-pow(r/(82.+26.*ray),1.5)); c+=vec3(.11,.10,.105)*exp(-r/190.);
 c+=vec3(.055,.045,.05)*smoothstep(380.,300.,r); c+=vec3(.05,.03,.035)*exp(-pow((r-330.)/22.,2.));
 float f=clamp(sl/300.,0.,1.); 
 vec2 g=p-(S+ax*sl*.585); float gr=length(g); float up=dot(g/max(gr,1.),-ax); c+=vec3(.34,.10,.05)*exp(-pow((gr-190.)/15.,2.))*smoothstep(-.25,.5,up)*smoothstep(1.02,.80,up)*f; c+=vec3(.07,.07,.075)*exp(-pow((gr-168.)/22.,2.))*smoothstep(-.4,.6,up)*f;
 float dn=dot(q/max(r,1.),ax); c+=vec3(.02,.05,.11)*exp(-pow((r-455.)/48.,2.))*smoothstep(.55,1.,dn)*f; c+=vec3(.05,.045,.05)*smoothstep(430.,330.,r)*smoothstep(.2,1.,dn)*f;
 g=p-S*(1.-1.15); float d=penta(g,56.); c+=(vec3(.05,.055,.065)*smoothstep(2.,-2.,d)+vec3(.018)*exp(-pow(d/5.,2.)))*f;
 g=p-S*(1.-1.63); d=penta(g,140.); c+=(vec3(.035,.032,.045)*smoothstep(3.,-3.,d)+vec3(.026,.012,.018)*exp(-pow(d/6.,2.)))*f;
 g=p-S*(1.-1.95); gr=length(g); c+=vec3(.016,.019,.016)*exp(-pow((gr-196.)/7.,2.))*f;
 float al=dot(p-S,ax), ac=dot(p-S,pe); // caustic slivers along the axis
 float T[12]; T[0]=.38;T[1]=.60;T[2]=.64;T[3]=.79;T[4]=1.27;T[5]=1.31;T[6]=1.48;T[7]=1.53;T[8]=1.57;T[9]=1.68;T[10]=1.74;T[11]=1.85;
 for(int i=0;i<12;i++){ float w=12.+22.*rnd(vec2(float(i),3.)); float e=al-T[i]*sl-ac*ac/150.; vec3 h=.6+.4*cos(6.28*(rnd(vec2(float(i),7.))+vec3(0.,.33,.67))); c+=h*.28*exp(-pow(e/2.2,2.))*exp(-pow(ac/w,2.))*f; }
 return c; }
void main(){ vec2 s=(vUv-.5)*vec2(uAsp,1.)/uFoc; vec2 u=undist(s); vec2 uv=u/uHalf*.5+.5; float z=texture(uD,uv).r;
 vec4 h=uReproj*vec4(uv*2.-1.,z*2.-1.,1.); vec2 v=(uv-(h.xy/h.w*.5+.5))*uShutter; float L=length(v*vec2(uAsp,1.)); if(L>.07)v*=.07/L;
 vec3 c=vec3(0.); vec2 px=.5/vec2(textureSize(uT,0)); 
 if(L*uRes.y<.6){ c=(texture(uT,uv+px*vec2(1.,1.)).rgb+texture(uT,uv+px*vec2(-1.,1.)).rgb+texture(uT,uv+px*vec2(1.,-1.)).rgb+texture(uT,uv-px).rgb)*.25; }
 else { float j=rnd(vUv*uRes+fract(uTime)*61.)-.5; for(int i=0;i<12;i++) c+=texture(uT,uv+v*((float(i)+.5+j)/12.-.5)).rgb; c/=12.; }
 if(uSunVis>.003){ vec3 f=flare((vUv-.5)*vec2(uAsp,1.)*1080.)*uSunVis; c=1.-(1.-min(c,1.))*exp(-f*1.6); }
 o=vec4(c,1.); }`;
// 2) composite video: encode to luma + 4px subcarrier with 180 degree line phase, decode with a notch filter -> dot crawl, chroma bleed
export const NTSC_F = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uRes; uniform float uFrame,uAmt;
const mat3 Y=mat3(.299,.5959,.2115,.587,-.2746,-.5227,.114,-.3213,.3112);
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); int W=int(uRes.x); float ln=float((p.y+int(uFrame))&1)*3.14159265; float y=0.,wy=0.,yb=0.,wb=0.,tr=0.,gx=0.; vec2 iq=vec2(0.); float wc=0.;
 for(int i=-14;i<=9;i++){ vec3 e=Y*texelFetch(uT,ivec2(clamp(p.x+i,0,W-1),p.y),0).rgb; float ph=1.5707963*float(p.x+i)+ln; vec2 cs=vec2(cos(ph),sin(ph)); float comp=e.x+dot(e.yz,cs)*.35*uAmt;
  float fi=float(i); float w=exp(-fi*fi/.75); y+=e.x*w; wy+=w; w=exp(-fi*fi/5.); yb+=e.x*w; wb+=w; if(i>=-3&&i<=3) gx+=e.x*sign(fi)*exp(-fi*fi/5.);
  float g=exp(-pow((fi+2.)/5.,2.)); iq+=(comp*cs*2.*.4+e.yz*.8)*g; wc+=g; if(i<-2) tr+=e.x*exp((fi+3.)/5.); }
 y/=wy; yb/=wb; iq/=wc; tr/=5.0; float hd=y-yb; y+=hd>0.?hd*1.05:max(hd*2.0,-.32); float ph=3.14159265*float(p.x)+ln; y+=clamp(abs(gx)*.20-.02,0.,.085)*cos(ph)*uAmt; y+=max(tr*.95-y-.18,0.)*.12;
 o=vec4(y*.5+.25,iq*.5+.5,1.); }`;
// 3) deck sharpening (vertical halo), tape noise, interlaced weave (only the current field's lines are written)
export const DECK_F = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uRes; uniform float uField,uTime,uWeave,uGl,uDark,uWhite;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float L(ivec2 p){return texelFetch(uT,clamp(p,ivec2(0),ivec2(uRes)-1),0).r*2.-.5;}
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); if(uWeave>.5&&(p.y&1)!=int(uField))discard;
 // tape damage: rows slip sideways, a noise bar rolls through
 float gf=floor(uTime*24.), bar=smoothstep(.12,.0,abs(fract(vUv.y+uTime*.7)-.5)-.02), sl=0.; if(uGl>.002){ float rw=h(vec2(floor(float(p.y)/6.),gf)); sl=(rw-.5)*uGl*uGl*70.*step(.55,h(vec2(floor(float(p.y)/22.),gf+3.)))+bar*uGl*(h(vec2(float(p.y),gf))-.3)*46.; p.x+=int(sl); }
 float y=L(p); vec2 gv=vUv+vec2(sl/uRes.x,0.); float b=(L(p+ivec2(0,1))+L(p-ivec2(0,1)))*.27+(L(p+ivec2(0,2))+L(p-ivec2(0,2)))*.16+(L(p+ivec2(0,3))+L(p-ivec2(0,3)))*.07; float vd=y-b; y+=vd>0.?min(vd*1.9,.24):max(vd*2.5,-.38);
 vec2 iq=(texture(uT,gv).gb+texture(uT,gv+vec2(0.,1./uRes.y)).gb)-1.; iq*=1.-.8*uGl; 
 float fr=floor(uTime*30.); iq*=1.-clamp(abs(vd)*3.2-.06,0.,.62); float n=h(vec2(floor(float(p.x)/3.),float(p.y))+fr*vec2(.713,.391))-.5, m=h(vec2(p)+fr*1.37)-.5; y+=n*.010+m*.008; iq+=(h(vec2(floor(float(p.x)/14.),floor(float(p.y)/2.))+fr*.77)-.5)*.007;
 vec3 c=vec3(y+.956*iq.x+.619*iq.y,y-.272*iq.x-.647*iq.y,y-1.106*iq.x+1.703*iq.y); 
 vec2 q=vUv; c+=.028*exp(-dot((q-vec2(.19,.704))*vec2(uRes.x/uRes.y,1.),(q-vec2(.19,.704))*vec2(uRes.x/uRes.y,1.))/.00006); // dust on the lens
 float rr=length((q-vec2(.967,.76))*vec2(uRes.x/uRes.y,1.)); c+=.010*smoothstep(.055,.045,rr);
 if(uGl>.002){ float w=h(vec2(floor(gl_FragCoord.x/4.),gl_FragCoord.y)+gf*.37); c=mix(c,vec3(w),clamp(uGl*(.10+bar*.75*step(.45,w))+max(uGl-.8,0.)*2.,0.,.9)); } c*=1.-uDark; c=mix(c,vec3(.97,.94,.98),uWhite); o=vec4(clamp(c,0.,1.),1.); }`;
export const COPY_F = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uRes; void main(){ vec2 p=vUv*uRes-.5,f=fract(p); f=f*f*(3.-2.*f)*.5+f*.5; o=vec4(texture(uT,(floor(p)+f+.5)/uRes).rgb,1.); }`;
