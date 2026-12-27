/* PINCEL · filtro de pintura: Kuwahara anisótropo con pesos polinómicos (Kyprianidis, Semmo, Kang y Döllner, 2010), halo de luz, color y textura de papel.
   gcc -O3 -march=native -fopenmp pincel.c -o pincel -lm
   uso: ... rgb24 | ./pincel ANCHO ALTO [radio 6] [halo .18] [papel .05] [saturación .9] [viñeta .3] | ... rgb24 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define MAX(a,b) ((a)>(b)?(a):(b))
#define MIN(a,b) ((a)<(b)?(a):(b))
static int W,H;
static void suave(float*a,float*t,int c,float s){int r=(int)ceilf(s*2.5f);float k[128],m=0;for(int i=-r;i<=r;i++)m+=k[i+r]=expf(-i*i/(2*s*s));for(int i=0;i<=2*r;i++)k[i]/=m;
#pragma omp parallel for
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float v[4]={0};for(int i=-r;i<=r;i++){int q=MIN(W-1,MAX(0,x+i));for(int j=0;j<c;j++)v[j]+=k[i+r]*a[(y*W+q)*c+j];}for(int j=0;j<c;j++)t[(y*W+x)*c+j]=v[j];}
#pragma omp parallel for
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float v[4]={0};for(int i=-r;i<=r;i++){int q=MIN(H-1,MAX(0,y+i));for(int j=0;j<c;j++)v[j]+=k[i+r]*t[(q*W+x)*c+j];}for(int j=0;j<c;j++)a[(y*W+x)*c+j]=v[j];}}
static float ruido(int x,int y){unsigned n=x*374761393u+y*668265263u;n=(n^(n>>13))*1274126177u;return((n^(n>>16))&0xffff)/65535.f;}
static float ondas(float x,float y){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return (ruido(i,j)*(1-a)+ruido(i+1,j)*a)*(1-b)+(ruido(i,j+1)*(1-a)+ruido(i+1,j+1)*a)*b;}
/* núcleos precalculados: NG direcciones de trazo por NA grados de alargamiento; cada muestra trae sus ocho pesos */
typedef float v8 __attribute__((vector_size(32)));
#define NG 96
#define NA 14
typedef struct{int n;int*o;short*i,*j;v8*w;}Nuc;static Nuc NU[NA][NG];static int RM;
static void nucleos(float R){RM=(int)ceilf(R*2)+1;for(int u=0;u<NA;u++)for(int g=0;g<NG;g++){Nuc*K=&NU[u][g];int cap=(2*RM+1)*(2*RM+1);K->o=malloc(cap*4);K->i=malloc(cap*2);K->j=malloc(cap*2);K->w=aligned_alloc(32,cap*32);K->n=0;
 float an=(u+.5f)/NA,al=g*(float)M_PI/NG,tx=cosf(al),ty=sinf(al),ra=R*(1+an),rb=R/(1+an);const float z=2.f/R,e=.84f;
 for(int j=-RM;j<=RM;j++)for(int i=-RM;i<=RM;i++){float p=(i*tx+j*ty)/ra*.5f,r=(-i*ty+j*tx)/rb*.5f,d2=p*p+r*r;if(d2>.25f)continue;p*=2;r*=2;d2*=4;float w[8],su=0,vx,vy,k;
     vx=z-e*p*p;vy=z-e*r*r;k=MAX(0,r+vx);su+=w[0]=k*k;k=MAX(0,-p+vy);su+=w[2]=k*k;k=MAX(0,-r+vx);su+=w[4]=k*k;k=MAX(0,p+vy);su+=w[6]=k*k;float p2=.70710678f*(p-r),r2=.70710678f*(p+r);vx=z-e*p2*p2;vy=z-e*r2*r2;k=MAX(0,r2+vx);su+=w[1]=k*k;k=MAX(0,-p2+vy);su+=w[3]=k*k;k=MAX(0,-r2+vx);su+=w[5]=k*k;k=MAX(0,p2+vy);su+=w[7]=k*k;
     if(su<=0)continue;float f=expf(-3.125f*d2)/su;for(int b=0;b<8;b++)K->w[K->n][b]=w[b]*f;K->i[K->n]=i;K->j[K->n]=j;K->o[K->n]=(j*W+i)*3;K->n++;}}}
int main(int n,char**v){W=atoi(v[1]);H=atoi(v[2]);float R=n>3?atof(v[3]):6,halo=n>4?atof(v[4]):.18f,pap=n>5?atof(v[5]):.05f,sat=n>6?atof(v[6]):.9f,vin=n>7?atof(v[7]):.3f;size_t N=(size_t)W*H;
 unsigned char*in=malloc(N*3);float*a=malloc(N*12),*o=malloc(N*12),*st=malloc(N*12),*t=malloc(N*16),*P=malloc(N*4);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float f=.45f*ondas(x*.55f,y*.55f)+.3f*ondas(x*.23f,y*.19f)+.25f*ondas(x*.05f,y*.31f);P[y*W+x]=(f-.5f)*2;}
 if(R>0)nucleos(R);int hw=W/8,hh=H/8;float*h=malloc((size_t)hw*hh*12);
 while(fread(in,1,N*3,stdin)==N*3){
#pragma omp parallel for
  for(size_t i=0;i<N*3;i++)a[i]=in[i]/255.f;
  if(R>0){
#pragma omp parallel for
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int x0=MAX(0,x-1),x1=MIN(W-1,x+1),y0=MAX(0,y-1),y1=MIN(H-1,y+1);float E=0,F=0,G=0;for(int c=0;c<3;c++){
#define A(p,q) a[((q)*W+(p))*3+c]
   float u=(A(x1,y0)+2*A(x1,y)+A(x1,y1)-A(x0,y0)-2*A(x0,y)-A(x0,y1))/4,w=(A(x0,y1)+2*A(x,y1)+A(x1,y1)-A(x0,y0)-2*A(x,y0)-A(x1,y0))/4;E+=u*u;F+=u*w;G+=w*w;}st[(y*W+x)*3]=E;st[(y*W+x)*3+1]=F;st[(y*W+x)*3+2]=G;}
  suave(st,t,3,2.6f);
#pragma omp parallel for schedule(dynamic,8)
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float E=st[(y*W+x)*3],F=st[(y*W+x)*3+1],G=st[(y*W+x)*3+2],d=sqrtf((E-G)*(E-G)+4*F*F),l1=(E+G+d)/2,l2=(E+G-d)/2,tx=l1-E,ty=-F,L=sqrtf(tx*tx+ty*ty);if(L<=1e-9f){tx=0;ty=1;}
   float an=l1+l2>1e-9f?(l1-l2)/(l1+l2):0,al=atan2f(ty,tx);if(al<0)al+=(float)M_PI;Nuc*k=&NU[MIN(NA-1,(int)(an*NA))][((int)(al*NG/(float)M_PI+.5f))%NG];
   v8 m0={0},m1={0},m2={0},mw={0},s0={0},s1={0},s2={0};
   if(x>=RM&&x<W-RM&&y>=RM&&y<H-RM){const float*c0=a+((size_t)y*W+x)*3;for(int q=0;q<k->n;q++){const float*c=c0+k->o[q];v8 w=k->w[q],p0=w*c[0],p1=w*c[1],p2=w*c[2];mw+=w;m0+=p0;m1+=p1;m2+=p2;s0+=p0*c[0];s1+=p1*c[1];s2+=p2*c[2];}}
   else for(int q=0;q<k->n;q++){const float*c=a+((size_t)MIN(H-1,MAX(0,y+k->j[q]))*W+MIN(W-1,MAX(0,x+k->i[q])))*3;v8 w=k->w[q],p0=w*c[0],p1=w*c[1],p2=w*c[2];mw+=w;m0+=p0;m1+=p1;m2+=p2;s0+=p0*c[0];s1+=p1*c[1];s2+=p2*c[2];}
   float O[3]={0},T=0;for(int b=0;b<8;b++){if(mw[b]<=0)continue;float u=1/mw[b],A0=m0[b]*u,A1=m1[b]*u,A2=m2[b]*u,q=(fabsf(s0[b]*u-A0*A0)+fabsf(s1[b]*u-A1*A1)+fabsf(s2[b]*u-A2*A2))*255*1.6f;q*=q;float f=1/(1+q*q)+1e-9f;T+=f;O[0]+=f*A0;O[1]+=f*A1;O[2]+=f*A2;}
   for(int c=0;c<3;c++){float q=O[c]/T;o[(y*W+x)*3+c]=q+.16f*(a[(y*W+x)*3+c]-q);}}   /* un poco del original, para no perder ojos ni letras */
  }else memcpy(o,a,N*12);
  /* halo: sólo lo que ya es claro */
#pragma omp parallel for
  for(int y=0;y<hh;y++)for(int x=0;x<hw;x++)for(int c=0;c<3;c++){float s=0;for(int j=0;j<8;j+=2)for(int i=0;i<8;i+=2){float q=o[((size_t)(y*8+j)*W+x*8+i)*3+c];s+=MAX(0,q-.62f);}h[(y*hw+x)*3+c]=s/16/.38f;}
  {int w0=W,h0=H;W=hw;H=hh;suave(h,t,3,5.f);W=w0;H=h0;}
#pragma omp parallel for
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float fx=MIN(hw-1.001f,MAX(0,(x-3.5f)/8)),fy=MIN(hh-1.001f,MAX(0,(y-3.5f)/8));int i=fx,j=fy;float u=fx-i,w=fy-j,*q=o+((size_t)y*W+x)*3,dx=(x-W*.5f)/W,dy=(y-H*.5f)/H,vi=1-vin*MAX(0,(dx*dx*1.5f+dy*dy*1.7f)-.12f)*1.9f,p=P[y*W+x];float r[3];
   for(int c=0;c<3;c++){float g=(h[(j*hw+i)*3+c]*(1-u)+h[(j*hw+i+1)*3+c]*u)*(1-w)+(h[((j+1)*hw+i)*3+c]*(1-u)+h[((j+1)*hw+i+1)*3+c]*u)*w;r[c]=q[c]+halo*g*(1-q[c]);}
   float l=.3f*r[0]+.59f*r[1]+.11f*r[2];for(int c=0;c<3;c++){float k=l+(r[c]-l)*sat;k*=vi;k+=pap*p*(.25f+k*(1-k)*3);in[((size_t)y*W+x)*3+c]=(unsigned char)(MIN(1,MAX(0,k))*255+.5f);}}
  fwrite(in,1,N*3,stdout);fflush(stdout);}
 return 0;}
