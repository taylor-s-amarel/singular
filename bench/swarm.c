// The ants' trail-following: smell ahead, turn, don't bump into each other, leave a trail; the trail spreads and fades.
#include <stdint.h>
#define G 512
#define C 128
#define MAXN 65536
static float px[MAXN], pz[MAXN], hd[MAXN], tr[G*G], t2[G*G]; static int32_t head[C*C], nxt[MAXN]; static uint32_t rs = 1u;
#define EX(n) __attribute__((export_name(#n)))
EX(px) float* X(){return px;} EX(tr) float* T(){return tr;}
static inline float rnd(){ rs ^= rs<<13; rs ^= rs>>17; rs ^= rs<<5; return (rs>>8)*(1.0f/16777216.0f); }
static inline float fsin(float x){ x -= 6.2831853f*__builtin_floorf(x*0.15915494f+0.5f); float y = 1.27323954f*x-0.405284735f*x*__builtin_fabsf(x); return 0.225f*(y*__builtin_fabsf(y)-y)+y; }
static inline float fcos(float x){ return fsin(x+1.5707963f); }
static inline float smell(float x, float z){ int i = (int)x & (G-1), j = (int)z & (G-1); return tr[j*G+i]; }
EX(init) void init(int n){ rs = 12345u; for(int i=0;i<n;i++){ px[i]=rnd()*G; pz[i]=rnd()*G; hd[i]=rnd()*6.2831853f; } for(int i=0;i<G*G;i++) tr[i]=0; }
EX(step) void step(int n){
  for(int i=0;i<C*C;i++) head[i]=-1; for(int i=0;i<n;i++){ int c = (((int)pz[i]>>2)&(C-1))*C+(((int)px[i]>>2)&(C-1)); nxt[i]=head[c]; head[c]=i; }
  for(int i=0;i<n;i++){ float x=px[i],z=pz[i],h=hd[i]; float a=smell(x+6*fcos(h),z+6*fsin(h)), l=smell(x+6*fcos(h-.6f),z+6*fsin(h-.6f)), r=smell(x+6*fcos(h+.6f),z+6*fsin(h+.6f)); if(!(a>l&&a>r)) h += l>r?-.25f: r>l?.25f:(rnd()-.5f)*.5f; h += (rnd()-.5f)*.12f;
    float sx=0,sz=0; int ci=((int)x>>2),cj=((int)z>>2); for(int dj=-1;dj<=1;dj++) for(int di=-1;di<=1;di++){ int c=((cj+dj)&(C-1))*C+((ci+di)&(C-1)); for(int k=head[c];k>=0;k=nxt[k]) if(k!=i){ float dx=x-px[k],dz=z-pz[k],d=dx*dx+dz*dz; if(d<6.f&&d>1e-5f){ float w=1.f/d; sx+=dx*w; sz+=dz*w; } } }
    x += fcos(h)*.9f+sx*.12f; z += fsin(h)*.9f+sz*.12f; if(x<0)x+=G; if(x>=G)x-=G; if(z<0)z+=G; if(z>=G)z-=G; px[i]=x; pz[i]=z; hd[i]=h; tr[((int)z&(G-1))*G+((int)x&(G-1))]+=1.f; }
  for(int j=0;j<G;j++){ float *u=tr+((j-1)&(G-1))*G,*m=tr+j*G,*d=tr+((j+1)&(G-1))*G,*o=t2+j*G; o[0]=m[0]*.94f; for(int i=1;i<G-1;i++) o[i]=(m[i]*4.f+(m[i-1]+m[i+1]+u[i]+d[i])*2.f+u[i-1]+u[i+1]+d[i-1]+d[i+1])*(.0625f*.94f); o[G-1]=m[G-1]*.94f; } __builtin_memcpy(tr,t2,sizeof tr);
}
