/* Vuelo de entrada a Autos (portada -> cielo de Mar del Plata -> salon -> auto -> stock). Pedido de Julian, 28 y 29/12/2026.
   El auto del salon cambia solo cada 10 dias, en el orden de AUTOS, y se saltean los que figuran vendidos o ya no estan en /agencia/.
   Para sumar uno: guardar <id>-salon.webp (de frente, patente tapada) y <id>-interior.webp, y agregar su linea.
     l, ly = faros (x de cada uno, y) · p = altura del parabrisas · y = altura del auto · t = pantalla o centro del tablero (x, y). Todo de 0 a 1.
   Imagen satelital: contiene datos Copernicus Sentinel modificados (2026). Las tomas bajas desde arriba son ilustrativas (IA). */
(()=>{
const AUTOS=[
{id:'466',n:'BMW X1',l:[.215,.775],ly:.562,p:.415,y:.55,t:[.559,.393]},
{id:'467',n:'Ford Ranger Raptor',l:[.2,.79],ly:.5,p:.37,y:.52,t:[.55,.43]},
{id:'478',n:'Mercedes-Benz GLC 300 Coupé',l:[.16,.79],ly:.53,p:.395,y:.52,t:[.52,.275]},
{id:'470',n:'Ford Maverick',l:[.235,.77],ly:.5,p:.35,y:.5,t:[.555,.31]},
{id:'462',n:'Volkswagen Tiguan',l:[.21,.84],ly:.56,p:.39,y:.53,t:[.51,.42]},
{id:'468',n:'Jeep Renegade',l:[.255,.77],ly:.52,p:.36,y:.5,t:[.58,.385]},
{id:'450',n:'Mercedes-Benz C250',l:[.19,.78],ly:.505,p:.36,y:.48,t:[.53,.32]},
{id:'443',n:'Toyota Corolla Cross',l:[.17,.82],ly:.455,p:.325,y:.46,t:[.86,.13]}];
const DESDE=Date.UTC(2026,11,29,3),DIAS=10; // 29/12/2026 00:00 de Argentina
const base=document.currentScript.src.replace(/[^/]*$/,'');
let v,cv,cx,l1,l2,au;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,st=(x,a,b)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const io=x=>x<.5?8*x**4:1-((-2*x+2)**4)/2;
let W,H,S,D;
const size=()=>{D=Math.min(devicePixelRatio||1,innerWidth<800?2:1.25);W=cv.width=Math.round(innerWidth*D);H=cv.height=Math.round(innerHeight*D);S=Math.max(W,H);const q=W>H?Math.PI/2:0;K[0][3]=K[1][3]=K[2][3]=-GA-q};

const im={};let falta=0;
const carga=n=>{if(im[n]!==undefined)return;im[n]=null;falta++;const i=new Image;i.onload=()=>(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(()=>{im[n]=i;falta--});i.onerror=()=>{delete im[n];falta=99};i.src=base+n+'.webp'};
// posiciones en metros dentro del recorte satelital de 26 km; A = Escollera Sur, B = Hipolito Yrigoyen 3756
const A=[15530,14200],B=[12282,11062],GA=.6,GB=.54;
// capas del vuelo: nombre, ancho real en metros, centro, giro
const L=[['ciudad',26000,[13000,13000],0],['puerto',6400,A,0],['barrio',6400,B,0],['escollera',150,A,GA],['manzanas',320,B,GB],['arriba',6.8,A,GA],['techo',125,B,GB]];
// guion: tiempo, altura (metros que entran en la diagonal), avance A->B, giro
const K=[[.35,3.6,0,0],[.62,5.5,0,0],[1.15,5.85,0,0],[1.5,124,0,-GA],[1.95,129,0,-GA],[2.35,4700,0,-.15],[2.8,5000,0,-.1],[3.2,14500,0,0],[4.2,14500,1,0],[4.55,5000,1,-.2],[5,4700,1,-.24],[5.35,275,1,-GB],[5.75,268,1,-GB],[6.07,107,1,-GB],[6.42,103,1,-GB],[6.75,14,1,-GB]];
const at=t=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],u=cl((t-a[0])/(b[0]-a[0])),q=Math.abs(Math.log(b[1]/a[1]))>.5||a[2]!==b[2],e=q?io(u):u;return[Math.exp(mix(Math.log(a[1]),Math.log(b[1]),e)),mix(a[2],b[2],e),mix(a[3],b[3],e)]};
function capa(t,al){
 const [h,ab,g]=at(t),px=S/h,x=mix(A[0],B[0],ab),y=mix(A[1],B[1],ab);
 for(const [n,m,c,r] of L){
  if(c===A&&ab>.02||c===B&&ab<.98)continue;
  const op=n==='ciudad'?1:1-st(h,m*.86,m);
  if(op<=0)continue;if(n==='ciudad'&&h<3500)continue;if(m===6400&&h<(ab<.5?120:260))continue;if((n==='escollera'||n==='manzanas')&&h<(n==='escollera'?5.8:105))continue;
  cx.save();cx.globalAlpha=op*al;cx.translate(W/2,H/2);cx.rotate(g);cx.translate((c[0]-x)*px,(c[1]-y)*px);cx.rotate(r);const w=m*px;cx.drawImage(im[n],-w/2,-w/2,w,w);cx.restore()}
 return h}
// foto a pantalla completa: fx,fy = punto que queda al centro (sin mostrar bordes), z = acercamiento
function foto(i,fx,fy,z,al,x0=.5,y0=.5){const s=Math.max(W/i.width,H/i.height)*z,w=i.width*s,h=i.height*s,x=cl(W*x0-fx*w,W-w,0),y=cl(H*y0-fy*h,H-h,0);cx.globalAlpha=al;cx.drawImage(i,x,y,w,h);cx.globalAlpha=1;return[x,y,w,h]}
function luz(x,y,r,a){if(a<=0)return;const g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(235,243,255,${a})`);g.addColorStop(.25,`rgba(190,215,255,${a*.35})`);g.addColorStop(1,'rgba(160,190,255,0)');cx.globalCompositeOperation='lighter';cx.fillStyle=g;cx.fillRect(x-r,y-r,2*r,2*r);cx.globalCompositeOperation='source-over'}
const FIN=10.2,pin=t=>{const o=st(t,4.3,4.55)*(1-st(t,5.95,6.1));if(o<=0)return;const p=(t*1.1)%1,R=Math.min(W,H);cx.lineWidth=3*D;cx.strokeStyle=`rgba(240,215,155,${o})`;cx.beginPath();cx.arc(W/2,H/2,R*.035,0,7);cx.stroke();cx.strokeStyle=`rgba(240,215,155,${o*(1-p)})`;cx.beginPath();cx.arc(W/2,H/2,R*(.035+p*.09),0,7);cx.stroke()};
function cuadro(t,al=1){
 if(t<.62){const e=st(t,0,.6);foto(im.portada,.45,mix(.62,.5,e),1+e*1.5,al);const o=st(t,.36,.6);if(o>0)capa(Math.max(t,.35),o*al);return}
 if(t<6.8)capa(t,al);
 if(t>=6.42&&t<8.1){ // el techo se abre: arranca mirando las chapas y baja hasta el auto
  const o=st(t,6.42,6.72),b=io(cl((t-6.45)/.75)),e=cl((t-7.4)/.65),p=e**3,z=mix(mix(1.9,1.02,b),7,p);
  const q=foto(im.salon,mix(.5,.5,b),mix(mix(.03,au.y,b),au.p,st(e,0,.6)),z,o*al);
  const f=st(t,7.02,7.1)*(1-.45*st(t,7.1,7.3))*(1-st(t,7.5,7.8))*al;for(const x of au.l)luz(q[0]+q[2]*x,q[1]+q[3]*au.ly,Math.min(W,H)*.34,f*.55)}
 if(t>=7.86){const o=st(t,7.86,8.1),e=cl((t-9.3)/.8),p=e**3,z=mix(mix(1.22,1.05,st(t,7.86,8.5))+.03*cl((t-8.5)/.8),9,p);
  foto(im.interior,mix(mix(.5,au.t[0],.3),au.t[0],st(e,0,.5)),mix(au.t[1]-.03,au.t[1],st(e,0,.5)),z,o*al)}
}
let t0=0,raf=0,ant=0,T=0,fin=null;
function pinta(t){
 cx.globalAlpha=1;cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#0a0a0a';cx.fillRect(0,0,W,H);
 cuadro(t);
 // barrido: se repiten instantes cercanos mientras la camara salta
 const [h1]=at(cl(t,.35,6.75)),[h0]=at(cl(t-.03,.35,6.75)),vel=t>.4&&t<6.75?Math.abs(Math.log(h1/h0)):t>7.7&&t<8.05||t>9.75?.25:0;
 if(vel>.06)for(let k=1;k<5;k++)cuadro(t-.011*k*(t>7?1:1),.5/(k*.75+.4));
 cx.globalAlpha=1;const br=cl(vel*.16,0,.13);if(br>.005){cx.fillStyle=`rgba(225,236,245,${br})`;cx.fillRect(0,0,W,H)}
 const g=cx.createRadialGradient(W/2,H/2,S*.25,W/2,H/2,S*.62);g.addColorStop(0,'rgba(10,10,10,0)');g.addColorStop(1,'rgba(10,10,10,.62)');cx.fillStyle=g;cx.fillRect(0,0,W,H);
 pin(t);const n=st(t,9.8,10.15);if(n>0){cx.fillStyle=`rgba(10,10,10,${n})`;cx.fillRect(0,0,W,H)}
 l1.style.opacity=st(t,3.05,3.25)*(1-st(t,4.1,4.25));l2.style.opacity=st(t,4.6,4.8)*(1-st(t,6,6.12));
}
function paso(n){const d=ant?Math.min(.1,(n-ant)/1000):0;ant=n;if(falta){if(falta>90||(t0+=d)>4)return cierra()}else{T+=d;pinta(T)}if(T>=FIN)return cierra();raf=requestAnimationFrame(paso)}
function cierra(){if(!raf)return;cancelAnimationFrame(raf);raf=0;const f=fin;fin=null;f&&f()}
function oculta(){if(v){v.className='';document.documentElement.style.overflow=''}}
function arma(){
 if(v)return;const s=document.createElement('style');s.textContent=`#vuelo{position:fixed;inset:0;z-index:20;background:#0a0a0a;visibility:hidden;opacity:0}
#vuelo.on{visibility:visible;opacity:1}#vuelo.off{visibility:hidden;opacity:0;transition:opacity .55s,visibility .55s}
#vuelo canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.vuelo-t{isolation:isolate;position:absolute;left:0;right:0;bottom:15%;text-align:center;opacity:0;padding:0 20px;text-shadow:0 2px 14px #000,0 1px 3px #000}
.vuelo-t b{display:block;font:400 clamp(34px,6vw,68px)/1.08 Anton,Impact,sans-serif;text-transform:uppercase;color:#e8e5de}
.vuelo-t::before{content:'';position:absolute;z-index:-1;inset:-70px 0 -60px;background:radial-gradient(closest-side,#0a0a0ad0,#0a0a0a00)}
.vuelo-t span{display:block;margin-top:8px;font:500 clamp(16px,1.9vw,22px)/1.5 Cinzel,serif;letter-spacing:.14em;color:#f0d79b}
.vuelo-b{min-height:44px;padding:10px 18px;background:#141414;border:1px solid #3a3a3a;border-radius:4px;color:#e8e5de;font:600 14px/1.2 Montserrat,sans-serif;cursor:pointer}
.vuelo-b:hover{border-color:#c6a35a}.vuelo-b:focus-visible{outline:2px solid #f0d79b;outline-offset:3px}
.vuelo-b{position:absolute;right:18px;bottom:18px}`;document.head.append(s);
 v=document.createElement('div');v.id='vuelo';v.innerHTML='<canvas aria-hidden="true"></canvas><div class="vuelo-t" aria-hidden="true"><b>Mar del Plata</b></div><div class="vuelo-t" aria-hidden="true"><b>La Guardería Auto House</b><span>Hipólito Yrigoyen 3756</span></div><button class="vuelo-b" type="button">Saltar</button>';
 document.body.append(v);cv=v.querySelector('canvas');cx=cv.getContext('2d',{alpha:false});[l1,l2]=v.querySelectorAll('.vuelo-t');v.querySelector('button').addEventListener('click',cierra);
 addEventListener('keydown',e=>{if(e.key==='Escape')cierra()});addEventListener('resize',()=>{if(raf)size()})}
// vendidos: ids con "vd":1 o que ya no figuran en el stock publicado. Sin ese dato no se saltea ninguno
function elige(html,ahora=Date.now()){
 const i=Math.max(0,Math.floor((ahora-DESDE)/864e5/DIAS)),hay=a=>{if(!html)return true;const m=html.match(new RegExp('"'+a.id+'": ?\\{"t"[^}]*\\}'));return!!m&&!/"vd": ?1/.test(m[0])};
 for(let k=0;k<AUTOS.length;k++){const a=AUTOS[(i+k)%AUTOS.length];if(hay(a))return a}return null}
function prepara(a){au=a;delete im.salon;delete im.interior;falta=0;for(const n of['portada','arriba','escollera','puerto','ciudad','barrio','manzanas','techo'])if(!im[n]){delete im[n];carga(n)}
 for(const [k,n] of[['salon',a.id+'-salon'],['interior',a.id+'-interior']]){falta++;const i=new Image;i.onload=()=>(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(()=>{if(au===a){im[k]=i;falta--}});i.onerror=()=>{if(au===a)falta=99};i.src=base+n+'.webp'}}
function vuela(f){if(raf)return;arma();fin=f;size();T=t0=ant=0;if(!falta)pinta(0);v.className='on';document.documentElement.style.overflow='hidden';v.querySelector('button').focus({preventScroll:true});raf=requestAnimationFrame(paso)}
window.VUELO={AUTOS,elige,prepara,vuela,oculta,_pinta:t=>{arma();size();v.className='on';pinta(t)},_falta:()=>falta};
})();
