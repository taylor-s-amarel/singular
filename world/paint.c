// paint: one picture of the world from above, 4096 wide. ./paint out/ world(0 now,1 fire,2 ice,3 water,4 earth) file.rgb [x z halfwidth]
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <math.h>
#include <string.h>
#define N 2048
#define SZ 3600.f
#define PI 3.14159265f
typedef float f; static f cl(f x,f a,f b){return x<a?a:x>b?b:x;} static f lerp(f a,f b,f t){return a+(b-a)*t;} static f sm(f a,f b,f x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline f hs(int x,int y,int s){uint32_t h=(uint32_t)x*374761393u+(uint32_t)y*668265263u+(uint32_t)s*1442695041u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777215.f;}
static f gn(f x,f y,int s){int i=(int)floorf(x),j=(int)floorf(y);f a=x-i,b=y-j,u=a*a*a*(a*(a*6-15)+10),v=b*b*b*(b*(b*6-15)+10);f g[4];for(int k=0;k<4;k++){int di=k&1,dj=k>>1;f t=hs(i+di,j+dj,s)*2*PI;g[k]=cosf(t)*(a-di)+sinf(t)*(b-dj);}return lerp(lerp(g[0],g[1],u),lerp(g[2],g[3],u),v)*1.5f;}
static f fbm(f x,f y,int o,int s){f a=.5f,v=0;for(int i=0;i<o;i++){v+=a*gn(x,y,s+i);f X=1.62f*x+1.18f*y+3.1f;y=-1.18f*x+1.62f*y-7.7f;x=X;a*=.5f;}return v;}
static inline f cub(f a,f b,f c,f d,f t){return b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));}
static f bic(const f*h,f u,f v){int i=(int)floorf(u),j=(int)floorf(v);f a=u-i,b=v-j,q[4];for(int k=-1;k<3;k++){int y=j+k<0?0:j+k>=N?N-1:j+k;f p[4];for(int l=-1;l<3;l++){int x=i+l<0?0:i+l>=N?N-1:i+l;p[l+1]=h[y*N+x];}q[k+1]=cub(p[0],p[1],p[2],p[3],a);}return cub(q[0],q[1],q[2],q[3],b);}
static f bil(const f*h,f u,f v){u=cl(u,0,N-1.001f);v=cl(v,0,N-1.001f);int i=(int)u,j=(int)v;f a=u-i,b=v-j;const f*p=h+j*N+i;return lerp(lerp(p[0],p[1],a),lerp(p[N],p[N+1],a),b);}
static void*rd(const char*d,const char*n,size_t sz){char p[256];snprintf(p,256,"%s/%s",d,n);FILE*q=fopen(p,"rb");void*m=malloc(sz);if(!q||fread(m,1,sz,q)!=sz){fprintf(stderr,"no %s\n",p);exit(1);}fclose(q);return m;}
enum{COAST,MARSH,FOREST,FUNGUS,CANYON,RUST,EMBER,GLASS,SALT,JUNGLE,HEATH,SNOW,BLACK,LAGOON,NB};
int main(int c,char**v){const char*D=v[1];int w=atoi(v[2]);size_t NN=(size_t)N*N;int P=c>7?atoi(v[7]):4096,FLAT=c>8;f cx=0,cz=0,hw=SZ/2;if(c>6){cx=atof(v[4]);cz=atof(v[5]);hw=atof(v[6]);}
  f*h=rd(D,"h.f32",NN*4),*W=rd(D,"w.f32",NN*4),*ao=rd(D,"ao.f32",NN*4);uint8_t*rgb=rd(D,"rgb.u8",NN*3),*mk=rd(D,"mk.u8",NN*4),*bm=rd(D,"b.u8",NN);f*lin[3];for(int q=0;q<3;q++){lin[q]=malloc(NN*4);for(size_t o=0;o<NN;o++)lin[q][o]=powf(rgb[o*3+q]/255.f,2.2f);}f*gl=malloc(NN*4),*em=malloc(NN*4),*wa=malloc(NN*4);for(size_t o=0;o<NN;o++){gl[o]=mk[o*4]/255.f;em[o]=mk[o*4+1]/255.f;wa[o]=W[o]<-900?-999:W[o];}
  // let the water reach a little under its banks
  f*w2=malloc(NN*4);for(int it=0;it<7;it++){memcpy(w2,wa,NN*4);for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){int o=j*N+i;if(w2[o]>-900)continue;f b=-999;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){f e=w2[o+y*N+x];if(e>b)b=e;}if(it<2||(b>.5f&&h[o]>b-1.5f)||b<=.5f)wa[o]=b;}}
  const f SEA[5]={0,-34,0,56,-15};f sea=SEA[w];size_t PP=(size_t)P*P;f*H=malloc(PP*4);uint8_t*out=malloc(PP*3);f px=2*hw/P; // height at the size of the picture, with finer stone
  #define WX(i) (cx-hw+((i)+.5f)*px)
  #define WZ(j) (cz-hw+((j)+.5f)*px)
  #define UV(x) (((x)+SZ/2)*N/SZ-.5f)
  for(int j=0;j<P;j++)for(int i=0;i<P;i++){f x=WX(i),z=WZ(j),y=bic(h,UV(x),UV(z));if(y>-60)y+=(.55f+.006f*fabsf(y))*fbm(x/7,z/7,3,501)*sm(-8,4,y);H[j*(size_t)P+i]=y;}
  // trees: little round crowns that throw a shadow
  f*T=calloc(PP,4);uint8_t*TC=calloc(PP,1);f g=4.6f;int g0=(int)floorf((cx-hw)/g)-2,g1=(int)ceilf((cx+hw)/g)+2,k0=(int)floorf((cz-hw)/g)-2,k1=(int)ceilf((cz+hw)/g)+2; static const f DN[NB]={.05f,.42f,.92f,.66f,.05f,.02f,.05f,.0f,.0f,.96f,.05f,.42f,.02f,.3f},SIZ[NB]={2.2f,2.1f,2.9f,3.0f,1.8f,1.6f,1.5f,1,1,3.3f,1.6f,2.1f,1.3f,2.2f};
  for(int b=k0;b<k1;b++)for(int a=g0;a<g1;a++){f x=(a+hs(a,b,601))*g,z=(b+hs(a,b,602))*g,u=UV(x),q=UV(z);if(u<2||q<2||u>N-3||q>N-3)continue;int o=(int)(q+.5f)*N+(int)(u+.5f),B=bm[o];f y=h[o];if(y<1.5f||(wa[o]>-900&&wa[o]>y-.3f)||y<sea+1)continue;f sl=hypotf(h[o+1]-h[o-1],h[o+N]-h[o-N])/(2*SZ/N),dn=DN[B];if(w==4)dn=B==CANYON?.12f:B==BLACK||B==SNOW?.5f:.62f;dn*=sm(1.15f,.55f,sl)*sm(-.42f,.12f,fbm(x/46,z/46,4,603)+.18f*(dn>.8f));if(B==SNOW&&y>230)dn=0;if(hs(a,b,604)>dn)continue;f R=SIZ[B]*(.62f+.7f*hs(a,b,605))*(w==4&&B!=SNOW?1.1f:1)*.62f;int ci=(int)((x-cx+hw)/px),cj=(int)((z-cz+hw)/px),e=(int)(R/px)+1;for(int jj=cj-e;jj<=cj+e;jj++)for(int ii=ci-e;ii<=ci+e;ii++){if(ii<0||jj<0||ii>=P||jj>=P)continue;f dx=WX(ii)-x,dz=WZ(jj)-z,d2=(dx*dx+dz*dz)/(R*R);if(d2>1)continue;f tp=R*1.5f*sqrtf(1-d2)+R*.5f;size_t p=jj*(size_t)P+ii;if(tp>T[p]){T[p]=tp;TC[p]=(uint8_t)(1+B+16*(int)(hs(a,b,606)*7.99f));}}}
  f Lx=-.52f,Ly=.62f,Lz=-.58f; // light from the top left, as on every good map
  for(int j=0;j<P;j++)for(int i=0;i<P;i++){size_t p=j*(size_t)P+i;f x=WX(i),z=WZ(j),u=UV(x),q=UV(z),y=H[p];int i1=i<P-1?i+1:i,i0=i?i-1:i,j1=j<P-1?j+1:j,j0=j?j-1:j;
    #define TH(a) (H[a]+T[a])
    f gx=(TH(j*(size_t)P+i1)-TH(j*(size_t)P+i0))/((i1-i0)*px),gz=(TH(j1*(size_t)P+i)-TH(j0*(size_t)P+i))/((j1-j0)*px),l=sqrtf(1+gx*gx+gz*gz),s=cl((-gx*Lx+Ly-gz*Lz)/l,0,1);
    int out_=u<0||q<0||u>N-1||q>N-1;int o=(int)cl(q+.5f,0,N-1)*N+(int)cl(u+.5f,0,N-1),B=bm[o];f A=cl(bil(ao,u,q),0,1),C[3];for(int k=0;k<3;k++)C[k]=bil(lin[k],u,q);f G=bil(gl,u,q),E=bil(em,u,q),wl=out_?0:wa[o];if(wl>-900)wl=bil(wa,u,q)<-50?wa[o]:bil(wa,u,q);
    // the long shadow of a mountain
    f top=fmaxf(TH(p),wl>-900?wl:-999),sh=1;{f t=2.2f*px,yy=top+.3f;for(int k=0;k<46;k++){f sx=i+Lx*t/px,sy=j+Lz*t/px;if(sx<0||sy<0||sx>=P||sy>=P)break;f hh=TH((int)sy*(size_t)P+(int)sx),d=(yy+t*Ly/.78f*1.25f)-hh;if(d<0){sh=fminf(sh,0.f);break;}sh=fminf(sh,d/(t*.10f+.2f));t*=1.13f;t+=.5f*px;}sh=.24f+.76f*sm(0,1,cl(sh,0,1));}
    f n1=fbm(x/60,z/60,4,511),n2=fbm(x/8,z/8,3,513),n3=fbm(x/2.6f,z/2.6f,2,515);int tr=TC[p];
    if(w==4){ // before the war: no craters, no ash. Meadows, woods, fields
      static const f Q[3][3]={{.085f,.15f,.035f},{.20f,.24f,.07f},{.34f,.30f,.12f}};f t=cl(.5f+.9f*n1+.3f*n2,0,1);f e=sm(150,290,y+60*n1);for(int k=0;k<3;k++){f b=t<.5f?lerp(Q[0][k],Q[1][k],t*2):lerp(Q[1][k],Q[2][k],t*2-1);f own=C[k];int keep=B==GLASS||B==SNOW||B==SALT||B==CANYON||B==COAST||B==LAGOON;C[k]=lerp(b,own,keep?.62f:.10f);if(B==SNOW||B==BLACK)C[k]=lerp(C[k],.80f+.05f*k,e*sm(1.1f,.6f,hypotf(gx,gz)));}f rk=sm(.75f,1.3f,hypotf(gx,gz));C[0]=lerp(C[0],.26f,rk);C[1]=lerp(C[1],.23f,rk);C[2]=lerp(C[2],.19f,rk);f fx=floorf((x*.8f+z*.6f)/17),fz=floorf((z*.8f-x*.6f)/11),fl=hs((int)fx,(int)fz,521);f fr=sm(.22f,.12f,hypotf(gx,gz))*sm(.05f,.2f,n1+.12f)*(y>4&&y<150);if(!tr&&fr>0){f a=fabsf((x*.8f+z*.6f)/17-fx-.5f),b=fabsf((z*.8f-x*.6f)/11-fz-.5f),ed=sm(.5f,.44f,fmaxf(a,b));C[0]=lerp(C[0],(.26f+.26f*fl)*ed,fr*.8f);C[1]=lerp(C[1],(.25f+.14f*hs((int)fx,(int)fz,522))*ed,fr*.8f);C[2]=lerp(C[2],(.06f+.06f*fl)*ed,fr*.8f);}E=0;G*=.4f;}
    if(tr){int b=(tr-1)&15;f k=.78f+.07f*((tr-1)>>4);static const f TR[NB][3]={{.10f,.20f,.045f},{.11f,.20f,.045f},{.060f,.130f,.022f},{.20f,.12f,.34f},{.16f,.17f,.05f},{.12f,.06f,.03f},{.05f,.03f,.025f},{.5f,.4f,.2f},{.8f,.8f,.8f},{.020f,.140f,.045f},{.13f,.15f,.05f},{.055f,.085f,.060f},{.04f,.035f,.05f},{.09f,.22f,.05f}};f q0=k;for(int a=0;a<3;a++)C[a]=TR[b][a]*q0*(1+.5f*n3);if(b==FUNGUS){int v2=((tr-1)>>4)%4;if(v2==1){C[0]=.03f;C[1]=.34f;C[2]=.32f;E=fmaxf(E,.35f);}else if(v2==2){C[0]=.62f;C[1]=.22f;C[2]=.05f;E=fmaxf(E,.25f);}}if(b==SNOW){f sn=sm(.35f,.8f,s);for(int a=0;a<3;a++)C[a]=lerp(C[a],.82f,sn*.75f);}if(w==4&&b!=SNOW){C[0]=.065f*k;C[1]=.135f*k;C[2]=.026f*k;}}
    else for(int k=0;k<3;k++)C[k]*=1+.34f*n2+.22f*n3;
    if(FLAT){for(int k=0;k<3;k++)out[p*3+k]=(uint8_t)(255*powf(cl(C[k]*(tr?.80f+.5f*(s-.6f):1),0,1),1/2.2f)+.5f);continue;}
    f sun[3]={2.05f,1.86f,1.55f},amb[3]={.30f,.37f,.47f};if(w==1){sun[0]=1.75f;sun[1]=1.05f;sun[2]=.62f;amb[0]=.34f;amb[1]=.20f;amb[2]=.19f;}if(w==2){sun[0]=1.45f;sun[1]=1.62f;sun[2]=1.80f;amb[0]=.34f;amb[1]=.44f;amb[2]=.58f;}if(w==3){sun[0]=1.05f;sun[1]=1.60f;sun[2]=1.52f;amb[0]=.16f;amb[1]=.38f;amb[2]=.42f;}if(w==4){sun[0]=2.35f;sun[1]=1.98f;sun[2]=1.42f;amb[0]=.42f;amb[1]=.38f;amb[2]=.36f;}
    f Eg[3]={0,0,0};int kind=mk[o*4+3];f em_=E;if(w!=1&&w!=4){f tone[3]={2.4f,.62f,.07f};if(kind>200){tone[0]=2.2f;tone[1]=.12f;tone[2]=.07f;}else if(kind>90){tone[0]=.12f;tone[1]=.60f;tone[2]=.52f;}for(int k=0;k<3;k++)Eg[k]+=tone[k]*em_*.9f;}
    if(w==1){f c1=fabsf(fbm(x/95,z/95,4,531)),c2=fabsf(fbm(x/33,z/33,4,533)),k=(sm(.020f,0,c1)+.45f*sm(.030f,0,c2)*sm(.0f,.35f,n1))*(.5f+.5f*n2+.4f);for(int a=0;a<3;a++){f lum=.3f*C[0]+.55f*C[1]+.15f*C[2];static const f bt[3]={.55f,.34f,.24f};C[a]=lerp(C[a],lum*bt[a]+.010f,.80f);}Eg[0]+=2.6f*k;Eg[1]+=.60f*k;Eg[2]+=.06f*k;if(tr&&((tr-1)>>4)%3==0){Eg[0]+=.55f;Eg[1]+=.13f;}}
    if(w==2){f k=sm(.95f,.45f,hypotf(gx,gz))*.9f;if(tr)k=sm(.3f,.75f,s)*.8f;C[0]=lerp(C[0]*.45f+.10f,.84f,k);C[1]=lerp(C[1]*.50f+.14f,.90f,k);C[2]=lerp(C[2]*.55f+.20f,.96f,k);for(int a=0;a<3;a++)Eg[a]*=.15f;}
    if(w==3){C[0]*=.42f;C[1]*=.95f;C[2]*=.90f;f ca=fabsf(fbm(x/15,z/15,3,541)),k=sm(.07f,0,ca);Eg[1]+=.05f*k;Eg[2]+=.045f*k;Eg[1]+=.012f;Eg[2]+=.014f;}
    f lit=s*sh/.66f,o3[3];for(int k=0;k<3;k++)o3[k]=C[k]*(amb[k]*powf(A,1.15f)*(.8f+.4f*Ly/l)+sun[k]*lit*.62f)+Eg[k];if(G>.02f){f sp=powf(cl(s,0,1),14)*sh*G;for(int k=0;k<3;k++)o3[k]+=sp*.9f;}
    // ---- water
    f lev=-999;int river=0;if(wl>-900){lev=wl;if(wl<.5f&&wl>-.5f)lev=sea;else river=1;}if(sea>lev&&(w==3||y<sea||out_))lev=fmaxf(lev,sea);if(w==4&&y<sea)lev=sea;if(out_){y=-70;lev=sea;}
    
    if(lev>y){f d=lev-y,t=1-expf(-d*.085f),fo=0;f wv=fbm(x/26+3,z/26,4,551),sl=sm(0,.5f,hypotf(gx,gz));f dc[3]={.006f,.050f,.085f},sc[3]={.055f,.300f,.300f};if(river){sc[0]=.045f;sc[1]=.215f;sc[2]=.225f;dc[0]=.008f;dc[1]=.085f;dc[2]=.110f;}
      if(river&&w!=4){if(B==EMBER||B==RUST){if(B==EMBER){sc[0]=2.3f;sc[1]=.50f;sc[2]=.05f;dc[0]=2.9f;dc[1]=.95f;dc[2]=.14f;f cr=sm(.02f,.16f,fabsf(fbm(x/9,z/9,4,553)));for(int k=0;k<3;k++){sc[k]=lerp(sc[k]*1.2f,.05f,cr*.75f);dc[k]=lerp(dc[k],.06f,cr*.6f);}}else{sc[0]=.22f;sc[1]=.10f;sc[2]=.04f;dc[0]=.16f;dc[1]=.06f;dc[2]=.03f;}}else if(B==BLACK){sc[0]=.30f;sc[1]=.030f;sc[2]=.025f;dc[0]=.42f;dc[1]=.03f;dc[2]=.03f;}else if(B==SNOW){sc[0]=.34f;sc[1]=.58f;sc[2]=.68f;dc[0]=.10f;dc[1]=.34f;dc[2]=.50f;}else if(B==SALT){sc[0]=.60f;sc[1]=.72f;sc[2]=.74f;dc[0]=.40f;dc[1]=.62f;dc[2]=.66f;}else if(B==FUNGUS){sc[0]=.10f;sc[1]=.26f;sc[2]=.34f;dc[0]=.05f;dc[1]=.10f;dc[2]=.24f;}else if(B==JUNGLE){sc[0]=.03f;sc[1]=.24f;sc[2]=.16f;dc[0]=.01f;dc[1]=.10f;dc[2]=.08f;}}
      if(w==1){f c1=fabsf(fbm(x/130,z/130,5,555)),c2=fabsf(fbm(x/42,z/42,4,556)),k=sm(.028f,0,c1)+.5f*sm(.03f,0,c2)*sm(-.1f,.3f,n1)+(river?.8f:0);k=cl(k,0,1);f pl=.75f+.5f*fbm(x/60,z/60,4,558);sc[0]=lerp(.050f*pl,2.3f,k);sc[1]=lerp(.030f*pl,.52f,k);sc[2]=lerp(.026f*pl,.05f,k);for(int a=0;a<3;a++)dc[a]=sc[a]*.9f;t=.3f;}
      if(w==2){f cr=sm(.016f,.0f,fabsf(fbm(x/150,z/150,5,557))),c2=sm(.02f,0,fabsf(fbm(x/48,z/48,4,559)))*(.5f+.5f*n1+.3f);for(int k=0;k<3;k++){f ic=.52f+.10f*k+.12f*wv;ic=lerp(ic,k==0?.10f:k==1?.24f:.34f,cr*.8f);ic=lerp(ic,.95f,c2*.35f);sc[k]=ic;dc[k]=ic*.78f;}t*=.8f;}
      if(w==3){sc[0]=.02f;sc[1]=.34f;sc[2]=.32f;dc[0]=.002f;dc[1]=.050f;dc[2]=.070f;}
      f bed[3];for(int k=0;k<3;k++)bed[k]=o3[k]*expf(-d*(k==0?.42f:k==1?.20f:.17f));if(!river&&w!=2){f e1=d/(w==3?5.f:3.4f);fo=sm(.9f,.0f,e1)*.55f;f r2=fabsf(d-6.5f-3*wv)/1.1f,r3=fabsf(d-12.f-5*wv)/1.5f;fo=fmaxf(fo,.30f*sm(1,0,r2)*sm(-.1f,.25f,n1+.1f));fo=fmaxf(fo,.18f*sm(1,0,r3)*sm(0,.3f,n1));if(w==1)fo*=0;}
      f sp=w==1?0:.05f*sm(.1f,.5f,wv)+.018f*n2;for(int k=0;k<3;k++){f a=lerp(sc[k],dc[k],t)*(w==1?1:.72f+.4f*sh)*(1+.18f*wv)+sp*.25f;f mixw=w==2?cl(d*2,0,1):cl(.30f+d*.16f,0,1);if(river)mixw=cl(.62f+d*.2f,0,1);if(w==1)mixw=1;o3[k]=lerp(bed[k],a,mixw);o3[k]=lerp(o3[k],.86f,cl(fo,0,1)*(w==3?.5f:.8f));}}
    else if(w==1&&wl>-900){for(int k=0;k<3;k++)o3[k]=o3[k]*.9f+(k==0?.06f:k==1?.03f:.015f);}
    f ex=1.06f;for(int k=0;k<3;k++){f a=o3[k]*ex*.92f;a=(a*(2.51f*a+.03f))/(a*(2.43f*a+.59f)+.14f);out[p*3+k]=(uint8_t)(255*powf(cl(a,0,1),1/2.2f)+.5f);}}
  FILE*q=fopen(v[3],"wb");fwrite(out,3,PP,q);fclose(q);return 0;}
