// Lays the recorded windows out as one film: every frame shows what each window showed at that moment.
// scene2.ts [TAKE] [seconds,…]: with seconds, only those stills. Four pages of the browser draw at once.
import { chromium } from "playwright";
import { mkdirSync, rmSync } from "node:fs";
const d=import.meta.dir,FPS=30,W=1440,H=810;const TK=d+"/"+(process.argv[2]??"take");const only=process.argv[3]?.split(",").map(Number);
const lines=async(f:string)=>(await Bun.file(f).text()).trim().split("\n").map(l=>JSON.parse(l));
const M=Object.fromEntries((await lines(TK+"/marks.jsonl")).map(m=>[m.m,m.t]));
const win:any={};for(const n of ["shop","kafka","aws","mail"])win[n]={dir:`${TK}/${n}/`,f:await lines(`${TK}/${n}/frames.jsonl`)};
const appf=async(p:string)=>(await lines(`${d}/${p}/frames.jsonl`)).map((x:any)=>({t:x.ms,file:`${p}/${x.file}`}));win.app={dir:d+"/",f:[...await appf("app"),...await appf("app-b")]};
const at=(n:string,t:number)=>{const f=win[n].f;let lo=0,hi=f.length-1;while(lo<hi){const m=(lo+hi+1)>>1;f[m].t<=t?lo=m:hi=m-1}return win[n].dir+f[lo].file};
// What part of each window's picture is shown, in its own points: [width of the picture, x, y, w, h].
const crop:any={app:[1440,24,332,1392,500],shop:[1000,0,0,1000,900],kafka:[1000,48,350,952,384],aws:[1000,48,0,952,384],mail:[900,0,0,900,400]};
const BAR=38;const name:any={app:"The doze app",shop:"storefront.market.doze",kafka:"Kafka, live",aws:"AWS, live",mail:"Mailbox"};
type P=[number,number,number,number];const M0:P=[24,494,460,0];const K0:P=[1460,20,860,0],A0:P=[1460,350,860,0];
const paid=M.pay,done=M.delivered;const wide:P=[436,150,984,1],back:P=[640,56,1080,1];
const S:{t:number;say:string;sub:string;p:Record<string,P>}[]=[
 {t:M.open-2300,say:"The shop is asleep.",sub:"So are its gateway and sign-in.",p:{app:wide,shop:[24,150,392,1],kafka:K0,aws:A0,mail:M0}},
 {t:M.open,say:"Somebody opens it.",sub:"doze wakes what the page needs, in order.",p:{app:wide,shop:[24,150,392,1],kafka:K0,aws:A0,mail:M0}},
 {t:M["shop-loaded"]+1100,say:"They want croissants.",sub:"Search is Postgres. The photos come from S3.",p:{app:back,shop:[40,20,700,1],kafka:K0,aws:A0,mail:M0}},
 {t:M.basket,say:"The basket knows what goes with them.",sub:"That’s recommendations, a service of its own.",p:{app:back,shop:[40,20,700,1],kafka:K0,aws:A0,mail:M0}},
 {t:paid-500,say:"They pay.",sub:"Now everybody has something to do.",p:{app:[1460,56,1080,0],shop:[24,20,500,1],kafka:[548,20,868,1],aws:[548,360,868,1],mail:M0}},
 {t:done+1400,say:"It’s on its way.",sub:"Payment, packing, a receipt and an email, all on one laptop.",p:{app:[1460,56,1080,0],shop:[24,20,500,1],kafka:[548,20,868,1],aws:[548,360,868,1],mail:[64,440,520,1]}},
 {t:done+4600,say:"Then they leave.",sub:"Two minutes later, the shop goes back to sleep.",p:{app:[80,100,1280,1],shop:[-620,150,392,0],kafka:K0,aws:A0,mail:[-620,440,520,0]}}];
const z:any={app:1,kafka:2,aws:3,shop:5,mail:6};
const CUT=[done+6200,M.asleep-1800],end=M.asleep+3800,start=S[0].t;const len=(end-start-(CUT[1]-CUT[0]))/1000;const wall=(s:number)=>{const t=start+s*1000;return t<CUT[0]?t:t+CUT[1]-CUT[0]};
const ease=(k:number)=>k<0?0:k>1?1:k<.5?4*k*k*k:1-(-2*k+2)**3/2;
const srv=Bun.serve({port:0,async fetch(r){const f=new URL(r.url).searchParams.get("f");return f?new Response(Bun.file(f)):new Response("",{status:404})}});
rmSync(d+"/out",{recursive:true,force:true});mkdirSync(d+"/out");const N=only?only.length:Math.floor(len*FPS);console.log("seconds",len.toFixed(1),"frames",N);
const b=await chromium.launch({channel:"chrome"});const LANES=only?1:4;
await Promise.all([...Array(LANES).keys()].map(async lane=>{const pg=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:4/3});await pg.goto(`http://127.0.0.1:${srv.port}/?f=${encodeURIComponent(d+"/stage2.html")}`);await pg.evaluate(()=>document.fonts.ready);
 for(let i=lane;i<N;i+=LANES){const s=only?only[i]:i/FPS,t=wall(s);let k=0;while(k+1<S.length&&S[k+1].t<=t)k++;const e=ease((t-S[k].t)/800),A=S[Math.max(0,k-1)].p,B=S[k].p;
 const w=Object.keys(crop).map(n=>{const p=A[n].map((v,j)=>v+(B[n][j]-v)*(k?e:1));const c=crop[n],q=p[2]/c[3];return{n,name:name[n],x:p[0],y:p[1],w:p[2],h:c[4]*q+BAR,o:p[3],z:z[n],iw:c[0]*q,ix:-c[1]*q,iy:-c[2]*q,src:p[3]>0.01?`/?f=${encodeURIComponent(at(n,t))}`:""}});
 await pg.evaluate(a=>(window as any).show(a),{w,say:S[k].say,sub:S[k].sub,o:Math.min(1,(t-S[k].t)/350)});
 await pg.screenshot({path:`${d}/out/${String(i+1).padStart(5,"0")}.jpg`,type:"jpeg",quality:95})}}));
await b.close();srv.stop(true);
if(!only)await Bun.$`ffmpeg -v error -y -framerate ${FPS} -i ${d}/out/%05d.jpg -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -movflags +faststart ${d}/film.mp4`;
