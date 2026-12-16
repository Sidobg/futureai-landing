/* firma gigante di FUTURE AI: lettere solo contorno, riempite di vetro liquido dove passa il mouse o il dito.
   Da «Fluid Type» di 21st.dev (reacthive), riscritto senza librerie: lettere del logo, colori caldi, scia automatica e tocco. */
(function(){
var box=document.getElementById('fg');if(!box||box.vetro)return;box.vetro=true;
var el=document.createElement('canvas'),gl=el.getContext('webgl2',{premultipliedAlpha:true,alpha:true,antialias:false});if(!gl)return;
if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return;
var dito=!matchMedia('(hover:hover) and (pointer:fine)').matches;
var COL=[[.80,.20,.02],[1,.60,.22],[.92,.10,.0],[1,.70,.34]],LINEA=[.62,.36,.20];
var T='#version 300 es\nprecision highp float;in vec2 vUv;out vec4 o;\n';
var VERT='#version 300 es\nin vec2 aPos;out vec2 vUv;void main(){vUv=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}';
var COPIA=T+'uniform sampler2D uT;void main(){o=texture(uT,vUv);}';
var SFUMA=T+'uniform sampler2D uT;uniform vec2 uD;void main(){vec4 c=texture(uT,vUv)*.1633;vec2 d=uD;c+=(texture(uT,vUv-d)+texture(uT,vUv+d))*.1531;d+=uD;c+=(texture(uT,vUv-d)+texture(uT,vUv+d))*.12245;d+=uD;c+=(texture(uT,vUv-d)+texture(uT,vUv+d))*.0918;d+=uD;c+=(texture(uT,vUv-d)+texture(uT,vUv+d))*.051;o=c;}';
/* la scia: xy velocita', z e w due pesi che svaniscono a ritmi diversi */
var SCIA=T+`uniform sampler2D uLow,uPrev;uniform vec2 uTexel;uniform vec4 uFrom,uTo;uniform float uPush;uniform vec3 uFade;uniform vec2 uVel;
void main(){vec2 pa=gl_FragCoord.xy-uFrom.xy,ba=uTo.xy-uFrom.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);
vec2 rw=mix(uFrom.zw,uTo.zw,h);float d=(1.-smoothstep(-.01,max(rw.x,1e-4),length(pa-ba*h)))*step(1e-4,rw.x);
vec2 push=(.5-texture(uLow,vUv).xy)*uPush;vec4 data=texture(uPrev,vUv+push*uTexel);data.xy-=.5;
vec4 delta=(uFade.xxyz-1.)*data;delta+=vec4(uVel*d,rw.yy*d);delta.zw=sign(delta.zw)*max(vec2(.004),abs(delta.zw));data+=delta;data.xy+=.5;o=clamp(data,0.,1.);}`;
/* la lente: luce calda vista attraverso il vetro, piena dentro le lettere e appena accennata fuori */
var VETRO=T+`uniform sampler2D uPaint,uMask,uLow;uniform vec2 uPT,uMT;uniform float uSeed,uTime;uniform vec3 uLinea,c0,c1,c2,c3;
const float uDisp=.1,spill=.14;
vec3 ramp(vec3 a,vec3 b,float x){vec3 c=mix(vec3(0.),a,smoothstep(.08,.42,x));c=mix(c,b,smoothstep(.42,.78,x));return mix(c,vec3(1.,.86,.62),smoothstep(.93,1.,x));}
float peso(vec2 p){vec4 d=texture(uPaint,p);return(d.z+d.w)*.5;}
vec3 scena(vec2 p){vec2 q=p*vec2(4.2,2.6);q+=.5*sin(q.yx*1.1+vec2(uTime*.16,-uTime*.12));q+=.22*sin(q.yx*2.7-uTime*.1);
float f=q.x*2.6+1.7*sin(q.y*1.3+q.x*.4),v=.5+.5*sin(f),k=floor((f-1.5708)/6.2832+.5),l=pow(v,2.);return mix(ramp(c0,c1,l),ramp(c2,c3,l),mod(k,2.));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float bordo(vec2 p,float s){vec2 t=uMT*s;return length(vec2(texture(uMask,p+vec2(t.x,0.)).r-texture(uMask,p-vec2(t.x,0.)).r,texture(uMask,p+vec2(0.,t.y)).r-texture(uMask,p-vec2(0.,t.y)).r));}
void main(){float dentro=texture(uMask,vUv).r,edge=smoothstep(.2,.8,bordo(vUv,1.));vec4 data=texture(uPaint,vUv);float w=(data.z+data.w)*.5;vec3 rgb=vec3(0.),rim=vec3(0.);float a=0.,cover=smoothstep(.004,.12,w);
if(w>.004&&(dentro>.0||w>.02||edge>.0)){vec2 vel=(.5-data.xy-.001)*2.*w;float bn=hash(gl_FragCoord.xy+uSeed);vec2 e=uPT*2.5;
vec2 g=vec2(peso(vUv+vec2(e.x,0.))-peso(vUv-vec2(e.x,0.)),peso(vUv+vec2(0.,e.y))-peso(vUv-vec2(0.,e.y)));vec3 n=normalize(vec3(-g*10.,1.));float body=smoothstep(0.,.5,w);vec2 refr=n.xy*.09*body;
vec4 soft=texture(uLow,vUv);float sw=(soft.z+soft.w)*.5,age=clamp(soft.z-soft.w,0.,1.);vec2 look=vUv*.3+n.xy*.6*body+(.5-soft.xy)*2.2+vec2(.9,-.5)*sw+vec2(age*1.8,age*.45);
vec2 vv=vel*6.*uPT,p=look+bn*vv,disp=(refr*uDisp*4.+vv*uDisp*2.+n.xy*uDisp*.04)*mix(.2,1.,body)*.4;vec3 col=vec3(0.);
for(int i=0;i<GIRI;i++){vec2 q=p+vv*PASSO*float(i);col.r+=scena(q+disp).r;col.g+=scena(q).g;col.b+=scena(q-disp).b;}col/=float(GIRI);
float fres=pow(1.-n.z,1.2);col*=.62+fres*2.2;col+=vec3(.20,.10,.05)*body*(.7+fres)*(1.-min(1.,max(col.r,max(col.g,col.b))));
float spec=pow(max(dot(n,normalize(vec3(-.45,.6,.9))),0.),28.);col+=vec3(1.,.95,.88)*spec*body;col=max(col,0.);
vec2 rq=vUv-n.xy*uMT*3.,rd=(n.xy*2.+normalize(vel+1e-5)*1.5)*uMT*(.5+uDisp*10.)*mix(.3,1.,body);
vec3 rr=smoothstep(vec3(.15),vec3(.8),vec3(bordo(rq+rd,1.5),bordo(rq,1.5),bordo(rq-rd,1.5)));rim=mix(vec3(dot(rr,vec3(.333))),rr,.35)*vec3(1.,.86,.7)*smoothstep(.03,.3,w)*(.5+fres);
float show=mix(spill*smoothstep(.02,.45,w),1.,dentro);col=mix(mix(vec3(dot(col,vec3(.3,.59,.11))),col,.6)*.7,col,dentro);rgb=col*cover*show;a=clamp(max(max(rgb.r,rgb.g),rgb.b)+cover*.3*show,0.,1.);}
/* a riposo una fascia di luce attraversa i contorni */
float z=fract((vUv.x+uTime*.25)/1.5),sw2=smoothstep(0.,.14,z)*(1.-smoothstep(.44,.6,z));vec3 line=uLinea*mix(.72,1.6,sw2);
rgb+=line*edge*(1.-cover)+rim*.85;float fill=(.03+.05*sw2)*dentro*(1.-cover);rgb+=vec3(1.,.48,.17)*fill;
a=max(a,max(line.r,max(line.g,line.b))*edge);a=max(max(a,fill),max(rim.r,max(rim.g,rim.b))*.85);o=vec4(rgb,min(a,1.));}`.replace(/GIRI/g,dito?'5':'9').replace('PASSO',dito?'3.6':'2.');
function pezzo(t,s){var h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)||'shader');return h}
var P={};try{var vs=pezzo(gl.VERTEX_SHADER,VERT);[['copia',COPIA],['sfuma',SFUMA],['scia',SCIA],['vetro',VETRO]].forEach(function(x){var p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,pezzo(gl.FRAGMENT_SHADER,x[1]));gl.bindAttribLocation(p,0,'aPos');gl.linkProgram(p);
  var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(var i=0;i<n;i++){var q=gl.getActiveUniform(p,i).name;u[q]=gl.getUniformLocation(p,q)}P[x[0]]={p:p,u:u}})}catch(e){console.warn('firma:',e.message);return}
gl.bindVertexArray(gl.createVertexArray());gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
var W=0,H=0,A=1,fatti=[],ora,prima,lo,lo2,mask=gl.createTexture(),via=[];
function modi(){[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(m){gl.texParameteri(gl.TEXTURE_2D,m[0],m[1])})}
function foglio(w,h){var t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);modi();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,w,h);gl.clearColor(.5,.5,0,0);gl.clear(gl.COLOR_BUFFER_BIT);var o={t:t,f:f,w:w,h:h};fatti.push(o);return o}
function su(d){gl.bindFramebuffer(gl.FRAMEBUFFER,d?d.f:null);gl.viewport(0,0,d?d.w:el.width,d?d.h:el.height);gl.drawArrays(gl.TRIANGLES,0,3)}
function lega(n,t){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);return n}
/* le lettere stanno dove le mette il CSS: qui si copiano solo posizione e misura */
function misura(){
  W=box.clientWidth;H=box.clientHeight;var d=Math.min(dito?2:1.5,devicePixelRatio||1),B=box.getBoundingClientRect(),c=document.createElement('canvas'),g=c.getContext('2d');
  el.width=c.width=Math.max(1,Math.round(W*d));el.height=c.height=Math.max(1,Math.round(H*d));g.fillStyle='#f00';via=[];
  [].forEach.call(box.querySelectorAll('svg'),function(s){var r=s.getBoundingClientRect(),v=s.viewBox.baseVal,k=r.width/v.width,x=r.left-B.left,y=r.top-B.top;g.setTransform(k*d,0,0,k*d,(x-v.x*k)*d,(y-v.y*k)*d);g.fill(new Path2D(s.querySelector('path').getAttribute('d')));via.push({x:x,y:y,w:r.width,h:r.height})});
  A=via[0].h*.68;/* altezza delle maiuscole */
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mask);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);modi();
  fatti.forEach(function(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f)});fatti=[];var q=dito?3:4;ora=foglio(Math.max(16,Math.round(W/q)),Math.max(16,Math.round(H/q)));prima=foglio(ora.w,ora.h);lo=foglio(Math.max(8,ora.w>>1),Math.max(8,ora.h>>1));lo2=foglio(lo.w,lo.h);vx=vy=0;nuovo=true}
var mx=0,my=0,px=0,py=0,vx=0,vy=0,visto=false,nuovo=true,fermo=0,da=[0,0,0,0],a=[0,0,0,0],vivo=0,mano=-1e5,giro=-1,nato=performance.now();
function passo(dt,solo){
  var f=dt*60,m=Math.hypot(mx-px,my-py)/f;fermo=m>.5?0:fermo+dt;
  var R=Math.min(120,A*.46),r=!visto||m<.3?0:solo?R*.8:R*(.4+.6*Math.min(m/50,1));r=r/H*ora.h;
  var s=Math.min(Math.max((fermo-.25)*2,0),1);da=a;a=[mx/W*ora.w,(1-my/H)*ora.h,r,1];if(nuovo&&visto){da=a.slice();nuovo=false}
  var sm=Math.pow(.8,f);vx=vx*sm+(a[0]-da[0])*dt*.8;vy=vy*sm+(a[1]-da[1])*dt*.8;px=mx;py=my;
  var t=ora;ora=prima;prima=t;var u=P.scia.u;gl.useProgram(P.scia.p);gl.uniform1i(u.uPrev,lega(0,prima.t));gl.uniform1i(u.uLow,lega(1,lo.t));gl.uniform2f(u.uTexel,1/ora.w,1/ora.h);gl.uniform4f(u.uFrom,da[0],da[1],da[2],da[3]);gl.uniform4f(u.uTo,a[0],a[1],a[2],a[3]);gl.uniform1f(u.uPush,22);
  var k=f*.4;gl.uniform3f(u.uFade,Math.pow(.96-s*.06,f),Math.pow(.92-s*.06,k),Math.pow(.75-s*.06,k));gl.uniform2f(u.uVel,vx,vy);su(ora);
  gl.useProgram(P.copia.p);gl.uniform1i(P.copia.u.uT,lega(0,ora.t));su(lo);gl.useProgram(P.sfuma.p);u=P.sfuma.u;for(var i=0;i<2;i++){gl.uniform1i(u.uT,lega(0,lo.t));gl.uniform2f(u.uD,1/lo.w,0);su(lo2);gl.uniform1i(u.uT,lega(0,lo2.t));gl.uniform2f(u.uD,0,1/lo.h);su(lo)}}
function mostra(t){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);var u=P.vetro.u;gl.useProgram(P.vetro.p);gl.uniform1i(u.uPaint,lega(0,ora.t));gl.uniform1i(u.uMask,lega(1,mask));gl.uniform1i(u.uLow,lega(2,lo.t));gl.uniform2f(u.uPT,1/ora.w,1/ora.h);gl.uniform2f(u.uMT,1/el.width,1/el.height);gl.uniform1f(u.uSeed,Math.random()*100);gl.uniform1f(u.uTime,(t-nato)/1000);gl.uniform3fv(u.uLinea,LINEA);for(var i=0;i<4;i++)gl.uniform3fv(u['c'+i],COL[i]);su(null);gl.disable(gl.BLEND)}
/* quando nessuno la tocca la scia passa da sola: prima su FUTURE, poi su AI */
function strada(q){var F=via[0],I=via[1],giu=I.y>F.y+F.h*.9,z=giu?.66:.84,b=F.y+F.h*.66;
  if(q<z){var u=q/z;return[F.x-F.w*.03+F.w*1.06*u,b+Math.sin(u*Math.PI*3.2)*A*.27]}
  var v=(q-z)/(1-z),f=b+Math.sin(Math.PI*3.2)*A*.27;if(giu&&v<.3){var h=v/.3;h=h*h*(3-2*h);return[F.x+F.w*1.03+(I.x+I.w*1.04-F.x-F.w*1.03)*h,f+(I.y+I.h*.42-f)*h]}
  var w=giu?(v-.3)/.7:v;return giu?[I.x+I.w*(1.04-1.1*w),I.y+I.h*(.42+.2*Math.sin(w*6))]:[F.x+F.w*1.03+(I.x+I.w*1.1-F.x-F.w*1.03)*w,f+(I.y+I.h*.5-f)*w]}
var raf=0,prec=0,vis=false,perso=false;
function ciclo(t){raf=0;if(perso)return;var dt=Math.min(1/20,Math.max(1/240,(t-prec)/1000));prec=t;var solo=t-mano>2600;
  if(solo){if(giro<0)giro=t+(mano>0?500:150);var q=(t-giro)/(dito?3000:2700);if(q>=0&&q<=1){var s=strada(q);mx=s[0];my=s[1];if(!visto){px=mx;py=my;visto=nuovo=true}vivo=t+3500}else if(q>1){visto=false;if(q>1)giro=t+3200}}
  if(t<vivo)passo(dt,solo);mostra(t);if(vis)raf=requestAnimationFrame(ciclo)}
function sveglia(){if(!raf&&vis&&!document.hidden){prec=performance.now();raf=requestAnimationFrame(ciclo)}}
function punta(x,y){var b=box.getBoundingClientRect(),t=performance.now();mx=x-b.left;my=y-b.top;if(!visto||t-mano>2600){px=mx;py=my;visto=nuovo=true}mano=t;giro=-1;vivo=t+3500;sveglia()}
box.addEventListener('pointermove',function(e){if(e.pointerType==='mouse')punta(e.clientX,e.clientY)});box.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')visto=false});
/* touch e non pointer: il telefono ferma i pointer appena la pagina scorre */
box.addEventListener('touchstart',function(e){visto=false;punta(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});box.addEventListener('touchmove',function(e){punta(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});box.addEventListener('touchend',function(){visto=false},{passive:true});
el.addEventListener('webglcontextlost',function(){perso=true;box.classList.remove('vivo');el.style.display='none'});
box.appendChild(el);misura();box.classList.add('vivo');
new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(!vis){giro=-1;visto=false}sveglia()},{threshold:.2}).observe(box);
document.addEventListener('visibilitychange',sveglia);
var tm=0;new ResizeObserver(function(){clearTimeout(tm);tm=setTimeout(function(){if(box.clientWidth!==W||box.clientHeight!==H){misura();mostra(performance.now())}},120)}).observe(box);
})();
