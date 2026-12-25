/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-unused-expressions -- compact drawing code, called from art.html */
// The site's own small film, drawn two ways: pencil on paper, and sprayed colour.
let seed=7;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),cl=v=>v<0?0:v>1?1:v,sm=t=>t*t*(3-2*t);
// ---- shapes as points
const circle=(x,y,r,n=90)=>Array.from({length:n+1},(_,i)=>[x+r*Math.cos(i/n*6.2832-1.2),y+r*Math.sin(i/n*6.2832-1.2)]);
const curve=(p,n=18)=>{const o=[];for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c;for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)))}}o.push(p[p.length-1]);return o};
const ground=(p,bottom)=>{const c=curve(p);return[...c,[c[c.length-1][0],bottom],[c[0][0],bottom]]};
const rr=(x,y,w,h,r,a=0)=>{const o=[],q=(cx,cy,s)=>{for(let i=0;i<=8;i++){const t=s+i/8*1.5708;o.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}};q(x+w-r,y+r,-1.5708);q(x+w-r,y+h-r,0);q(x+r,y+h-r,1.5708);q(x+r,y+r,3.1416);o.push(o[0]);const mx=x+w/2,my=y+h/2,c=Math.cos(a),s=Math.sin(a);return o.map(([u,v])=>[mx+(u-mx)*c-(v-my)*s,my+(u-mx)*s+(v-my)*c])};
const path=(p,close=true)=>{const g=new Path2D;p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();return g};
const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// ---- sprayed colour: light, base, dark from a light point, broken into grain
function spray(ctx,S,pts,[li,ba,da],lx,ly,R,G=.62,alpha=1){const W=ctx.canvas.width,H=ctx.canvas.height,m=make(W,H),x=m.getContext('2d',{willReadFrequently:true});x.scale(S,S);x.fill(path(pts));const im=x.getImageData(0,0,W,H),d=im.data;li=hex(li);ba=hex(ba);da=hex(da);
 for(let j=0,i=0;j<H;j++)for(let k=0;k<W;k++,i+=4){if(!d[i+3])continue;const t=Math.hypot(k/S-lx,j/S-ly)/R,v=cl(t+(rnd()+rnd()-1)*G*(.35+.65*Math.min(1,t*1.4)));const c=v<.5?mix(li,ba,sm(v*2)):mix(ba,da,sm(v*2-1));d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]*=alpha}
 x.setTransform(1,0,0,1,0,0);x.putImageData(im,0,0);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(m,0,0);ctx.restore()}
// ---- pencil: a few loose passes, then paper tooth; `fine` keeps the point sharp when a drawing is shown large
let fine=1;
function pencil(ctx,S,pts,col='#2b2f38',w=1.1,a=.9,loose=1.1,passes=3){const W=ctx.canvas.width,H=ctx.canvas.height,m=make(W,H),x=m.getContext('2d',{willReadFrequently:true});x.scale(S,S);x.strokeStyle=col;x.lineCap='round';x.lineJoin='round';
 for(let p=0;p<passes;p++){const f=.02+rnd()*.03,o=rnd()*9,q=rnd()*9,A=loose*(fine<1?.7:1)*(p?1:.35);x.globalAlpha=p?.42:.95;x.lineWidth=w*fine*(p?.75:1);const s=p&&pts.length>24?Math.floor(rnd()*pts.length*.12):0,e=p&&pts.length>24?pts.length-Math.floor(rnd()*pts.length*.1):pts.length;x.stroke(path(pts.slice(s,e).map(([u,v],i)=>[u+A*Math.sin(v*f*2+o+i*.05),v+A*Math.sin(u*f*2+q+i*.06)]),false))}
 const im=x.getImageData(0,0,W,H),d=im.data;for(let i=3;i<d.length;i+=4)if(d[i])d[i]*=a*(.45+.55*Math.sqrt(rnd()));x.setTransform(1,0,0,1,0,0);x.putImageData(im,0,0);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(m,0,0);ctx.restore()}
const hatch=(ctx,S,x,y,n,len,step,col='#2b2f38',a=.5)=>{for(let i=0;i<n;i++)pencil(ctx,S,curve([[x+i*step,y+rnd()*3],[x+i*step+len*.5,y-len*.42],[x+i*step+len,y-len*.8+rnd()*3]],5),col,.8,a,.5,1)};
// ---- palettes
const P={sky:['#ffb067','#cf553f','#4b1537'],skyW:['#e0694c','#86293b','#2b0f2a'],skyD:['#6b2340','#2f1230','#120818'],far:['#b8443f','#74253b','#33102b'],near:['#64203a','#2f1029','#120817'],sun:['#fff0cf','#ffa24e','#d23d34'],ball:['#fff2d6','#ff8e3e','#8d1c35'],dev:['#5b3a52','#22111f','#0c060f'],scr:['#ffe0a8','#ff8a3e','#c93f3a']};
const N={sky:['#9fb6e6','#3c5a9c','#131f42'],far:['#4a68a8','#28407a','#111c3c'],near:['#2c3f6b','#15203c','#0a1020'],sun:['#fffaf0','#f4d9ad','#c7a27c']};
// ---- six shots, 160 x 100
const SH=[
 {sun:[96,58,24],sky:'sky',near:[[0,70],[36,63],[84,60],[124,65],[160,59]],far:[[0,60],[50,56],[100,61],[160,52]]},
 {ball:[84,43,12],trail:[[108,33],[128,24.5],[146,17.5]],sky:'skyW',near:[[0,86],[40,71],[84,55],[126,37],[160,26]]},
 {ball:[70,56,45],sky:'skyD',speed:1},
 {sun:[62,42,15],sky:'sky',far:[[0,62],[24,46],[42,56],[74,34],[104,60],[132,47],[160,58]],near:[[0,84],[46,72],[98,79],[160,68]]},
 {ball:[100,50,25],sky:'skyD',dev:[52,16,38,72,6,0],near:[[0,90],[60,86],[110,88],[160,84]]},
 {sky:'skyW',dev:[30,22,98,56,8,-.07],hero:1,near:[[0,92],[60,89],[160,92]]},
 // the works page ends with this one, the contact page is coloured in by this one
 {sun:[116,43,16],ball:[52,57.6,8.5],trail:[[36,49.4],[24,43.4],[14,38.6]],sky:'sky',far:[[0,60],[26,50],[52,58],[92,41],[122,57],[160,48]],near:[[0,40],[26,54],[60,70],[104,80],[160,75]]},
 {sun:[104,46,19],ball:[38,50.4,8.5],sky:'sky',far:[[0,58],[34,48],[66,57],[104,60],[134,46],[160,52]],near:[[0,66],[38,59],[74,70],[118,80],[160,74]]}];
function shot(c,i,mode,W=160,H=100){const S=c.width/W,ctx=c.getContext('2d',{willReadFrequently:true}),s=SH[i],Q=mode=='night'?{...P,...N}:P;ctx.setTransform(S,0,0,S,0,0);seed=i*97+(mode=='night'?5:1);const film=mode!='pencil',D=(p,k,lx,ly,R,G,a)=>film?spray(ctx,S,p,Q[k],lx,ly,R,G,a):0,L=(p,...a)=>film?0:pencil(ctx,S,p,...a);
 const bl='#5aa0dc',box=[[0,0],[W,0],[W,H],[0,H]];
 const lx=s.sun?s.sun[0]:W*.9,ly=s.sun?s.sun[1]:-6;D(box,s.sky,lx,ly,s.sun?128:165);
 if(!film){L(rr(1.5,1.5,W-3,H-3,1.5),'#2b2f38',.7,.55,.5,2);L([[W/2,8],[W/2,H-8]],bl,.6,.5,.4,1);L([[8,H/2],[W-8,H/2]],bl,.6,.5,.4,1)}
 if(s.sun){D(circle(...s.sun),'sun',s.sun[0]+s.sun[2]*.3,s.sun[1]-s.sun[2]*.5,s.sun[2]*1.9,.5);L(circle(...s.sun),bl,.9,.8,1.3);L(circle(...s.sun),'#2b2f38',.85,.85,.8,2)}
 if(s.far){D(ground(s.far,H),'far',lx,ly,110);L(curve(s.far).map(([x,y])=>[Math.min(W-3,Math.max(3,x)),y]),'#2b2f38',.8,.7,.8,2)}
 if(s.trail)s.trail.forEach(([x,y],k)=>{D(circle(x,y,s.ball[2]),'ball',x+5,y-6,s.ball[2]*2,.5,[.42,.22,.1][k]);L(circle(x,y,s.ball[2]),bl,.8,[.75,.5,.32][k],.9,2)});
 if(s.ball){const[x,y,r]=s.ball;D(circle(x,y,r),'ball',x+r*.42,y-r*.5,r*1.72,.55);L(circle(x,y,r),bl,.9,.8,1.6);L(circle(x,y,r),'#2b2f38',.9,.9,.9,2);if(!film)hatch(ctx,S,x-r*.75,y+r*.62,5,r*.42,r*.16)}
 if(s.speed)[[126,30,150],[132,52,154],[124,74,148]].forEach(([a,y,b])=>{const l=curve([[a,y],[(a+b)/2,y-.6],[b,y]],6);film?pencil(ctx,S,l,'#ffcf94',1.5,.8,.3,1):L(l,'#2b2f38',.8,.7,.4,2)});
 if(s.dev){const[x,y,w,h,r,a]=s.dev,b=rr(x,y,w,h,r,a),k=rr(x+3,y+3,w-6,h-6,r-2,a);D(b,'dev',x+w,y-10,h*1.3,.4);D(k,'scr',x+w*.9,y-4,Math.max(w,h)*1.25,.5);L(b,'#2b2f38',.95,.9,.7);L(k,'#2b2f38',.7,.7,.6,2);
  if(s.hero){const cx=x+w*.5,cy=y+h*.52;D(circle(cx,cy,13),'sun',cx+4,cy-6,24,.4);L(circle(cx,cy,13),bl,.9,.8,1);L(circle(cx,cy,13),'#2b2f38',.8,.8,.6,2);for(let q=0;q<10;q++){const t=q/10*6.283,l=[[cx+17*Math.cos(t),cy+17*Math.sin(t)],[cx+21*Math.cos(t),cy+21*Math.sin(t)]];film?pencil(ctx,S,l,'#fff4dc',1.5,.95,.1,1):L(l,'#2b2f38',.8,.7,.2,1)}}}
 if(s.near){D(ground(s.near,H),'near',W*1.02,s.near[s.near.length-1][1]-14,150,.6);L(curve(s.near).map(([x,y])=>[Math.min(W-3,Math.max(3,x)),y]),'#2b2f38',1,.9,.9,2);if(!film)hatch(ctx,S,W*.2,H*.95,6,8,5,'#2b2f38',.35)}}
