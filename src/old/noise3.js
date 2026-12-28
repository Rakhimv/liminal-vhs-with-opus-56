// tileable 3D noise: R = billowy worley fbm (large), G = worley fbm (fine), B = value fbm
export function noise3(N=64,seed=7){let s=seed;const rnd=()=>{s=Math.imul(s^s>>>15,2246822519)+0x9E3779B9|0;let t=s^s>>>13;t=Math.imul(t,3266489917);return((t^t>>>16)>>>0)/4294967296};
  const cells=f=>{const a=new Float32Array(f*f*f*3);for(let i=0;i<a.length;i++)a[i]=rnd();return a};
  const wor=(f,c,x,y,z)=>{const X=x*f,Y=y*f,Z=z*f,ix=Math.floor(X),iy=Math.floor(Y),iz=Math.floor(Z);let m=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=(ix+i+f)%f,b=(iy+j+f)%f,d=(iz+k+f)%f,o=(d*f*f+b*f+a)*3,dx=ix+i+c[o]-X,dy=iy+j+c[o+1]-Y,dz=iz+k+c[o+2]-Z,q=dx*dx+dy*dy+dz*dz;if(q<m)m=q}return 1-Math.min(1,Math.sqrt(m))};
  const val=(f,c,x,y,z)=>{const X=x*f,Y=y*f,Z=z*f,ix=Math.floor(X),iy=Math.floor(Y),iz=Math.floor(Z),S=t=>t*t*(3-2*t),u=S(X-ix),v=S(Y-iy),w=S(Z-iz),g=(i,j,k)=>c[(((iz+k)%f)*f*f+((iy+j)%f)*f+(ix+i)%f)*3],L=(a,b,t)=>a+(b-a)*t;return L(L(L(g(0,0,0),g(1,0,0),u),L(g(0,1,0),g(1,1,0),u),v),L(L(g(0,0,1),g(1,0,1),u),L(g(0,1,1),g(1,1,1),u),v),w)};
  const F=[4,8,16,32].map(f=>[f,cells(f)]),D=new Uint8Array(N*N*N*4);let o=0;
  for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i/N,y=j/N,z=k/N,w=F.map(([f,c])=>wor(f,c,x,y,z)),v=F.map(([f,c])=>val(f,c,x,y,z));
    D[o++]=255*(w[0]*.6+w[1]*.28+w[2]*.12);D[o++]=255*(w[1]*.5+w[2]*.32+w[3]*.18);D[o++]=255*(v[0]*.5+v[1]*.27+v[2]*.15+v[3]*.08);D[o++]=255*w[0]}
  return D}
