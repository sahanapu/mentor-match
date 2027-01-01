const canvas=document.querySelector('canvas')
const corner = new URLSearchParams(location.search).get('layout') === 'profile'
if (corner) document.documentElement.classList.add('corner-ribbon')
const gl=canvas.getContext('webgl2',{alpha:corner,antialias:true})
const program=gl.createProgram()
function shader(type,code){
  const s=gl.createShader(type)
  gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code)
  gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
}
shader(gl.VERTEX_SHADER,`
uniform float t,aspect;
uniform vec2 halfSize, pointer, push;
uniform bool corner;
uniform int shape;
out vec3 pos,normal;
out vec2 uv;
vec3 surface(float u,float a){
 float v=sin(a), h=cos(a);
 float x=u+.08*v*sin(4.*u+.3)+.045*h*cos(6.*u);
 float center=.56*u-.35*sin(4.7*u+.24)+.023*sin(5.*u+t);
 float radius=.295+.27*min(u*u,1.45)+.038*sin(7.*u+.6*t);
 float y=center+radius*v+.04*h*sin(6.*u+a+.3*sin(t*.43));
 float fold=a+.68*sin(3.9*u+.3)+.043*sin(7.*u-t*.7);
 float z=radius*h*.75+.115*sin(4.*u+1.6*a)+.077*sin(3.4*fold)+.022*sin(6.*fold+u*3.+.32*sin(t*.72));
 if(corner){
  // A broad diagonal entry that turns down along the right edge.
  float progress=(u+1.8)/3.6;
  float sweep=1.-pow(1.-clamp(progress,0.,1.),1.65);
  float width=mix(.48,.23,smoothstep(.08,.94,progress));
  // Competition covers share the glass surface, lighting and motion.
  // Only the spine and taper change from one cover to the next.
  if(shape>0){
   float q=progress;
   if(shape==1) sweep=.48+.26*sin(5.1*q-.9);
   if(shape==2) sweep=.83-.66*q;
   if(shape==3) sweep=.76-.51*sin(3.14*q);
   if(shape==4) sweep=.48+.22*cos(9.*q);
   if(shape==5) sweep=.18+.63*smoothstep(.32,.7,q);
   if(shape==6) sweep=.2+.54*sin(3.14*q);
   if(shape==7) sweep=.48+.30*sin(6.28*q+.4);
   if(shape==8) sweep=.20+.61*q+.16*sin(10.*q);
   width=.21+.07*cos(5.*q+float(shape));
  }
  float crossSection=width*sin(fold);
  x=.10+1.07*sweep+crossSection+.035*h;
  y=-1.42+2.84*progress-.32*crossSection+.05*sin(t+u);
 }
 // Work in CSS pixels so the bend stays circular on wide screens.
 vec2 delta=(vec2(x,y)+1.)*halfSize-pointer;
 float weight=1.-smoothstep(0.,105.,length(delta));
 return vec3(vec2(x,y)+push*weight/halfSize,z);
}
void main(){
 uv=vec2(gl_VertexID%225,gl_VertexID/225)/vec2(224,112);
 uv=(uv-.5)*vec2(3.6,3.14159265);
 pos=surface(uv.x,uv.y);
 vec3 metric=vec3(aspect,1.,1.);
 vec3 du=surface(uv.x+.001,uv.y)-surface(uv.x-.001,uv.y);
 vec3 dv=surface(uv.x,uv.y+.001)-surface(uv.x,uv.y-.001);
 normal=normalize(cross(du*metric,dv*metric));
 gl_Position=vec4(pos.x,-pos.y,-pos.z*.55,1.);
}`)
shader(gl.FRAGMENT_SHADER,`
uniform float t,aspect;
in vec3 pos,normal;
in vec2 uv;
out vec4 color;
float soft(float x,float width){return exp(-x*x/(width*width));}
vec3 spectrum(float x){float hue=5.25+1.78*sin(x);
 return .73+.23*cos(hue+vec3(0.,-2.094,2.094));}
void main(){
 vec3 p=pos*vec3(aspect,1.,1.);
 vec3 n=normalize(normal);
 vec3 eye=normalize(vec3(-p.xy*.16,1.));
 vec3 r=reflect(-eye,n);
 float u=uv.x,a=uv.y;
 float phase=-3.9+1.75*sin(4.2*u-1.35*a+.12*sin(t))+.4*r.y+.24*sin(t*.73+u*5.);
 vec3 tint=spectrum(phase+3.9);
 float light=.38+.15*r.z+.16*sin(4.*u-2.*a+t*.6);
 vec3 col=mix(tint,vec3(1.),light);
 float f=r.y*.72+r.x*.38+r.z*.27+.22*sin(3.*u+t*.79)+.12*sin(t*1.4);
 float g=r.x*.7-r.z*.52+.21*cos(t+2.*u);
 vec3 film=spectrum(phase+4.8+2.*f);
 col=mix(col,film,.54*soft(f+.24,.24));
 col*=1.-.16*soft(f+.23,.13);
 col+=vec3(.14,.10,.07)*soft(g-.32,.26);
 col=mix(col,vec3(1.,.97,1.),.64*soft(f-.42,.18));
 float spec=soft(f-.38,.036)+.55*soft(f-.46,.012)+.85*soft(g+.56,.045)+.53*soft(f+.43,.018);
 col+=spec*(.31+.37*spectrum(phase+f*5.));
 float edge=1.570796-abs(a);
 col=mix(col,spectrum(phase+edge*13.+t*.4)*.64+.36,.57*soft(edge,.19));
 col+=.52*soft(edge-.11,.046)+.21*soft(edge-.23,.023);
 color=vec4(mix(clamp(col,0.,1.),vec3(.99,.975,1.),.24),1.);
}`)
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
gl.useProgram(program)
gl.clearColor(1,1,1,corner ? 0 : 1)
gl.enable(gl.DEPTH_TEST)
const uniform=name=>gl.getUniformLocation(program,name)
gl.uniform1i(uniform('corner'),Number(corner))
const shape=Number(new URLSearchParams(location.search).get('shape'))
gl.uniform1i(uniform('shape'),shape>=1 && shape<=8 ? shape : 0)
const aspect=uniform('aspect'),time=uniform('t'),pointer=uniform('pointer'),push=uniform('push')
// Adjacent triangles share vertices, including their surface normal calculations.
const indices=new Uint16Array(224*112*6)
for(let row=0,k=0;row<112;row++){
 for(let col=0;col<224;col++){
  const i=row*225+col
  indices[k++]=i; indices[k++]=i+1; indices[k++]=i+226
  indices[k++]=i; indices[k++]=i+226; indices[k++]=i+225
 }
}
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let x=0,y=0,dx=0,dy=0,tracking=false
canvas.addEventListener('pointermove',event=>{
 if(reduced.matches)return
 if(tracking){
  dx+=(event.clientX-x)*.09
  dy+=(event.clientY-y)*.09
  const limit=Math.max(1,Math.hypot(dx,dy)/3)
  dx/=limit
  dy/=limit
 }
 x=event.clientX
 y=event.clientY
 tracking=true
})
function release(){
 tracking=false
 dx=dy=0
}
canvas.addEventListener('pointerleave',release)
canvas.addEventListener('pointercancel',release)
reduced.addEventListener('change',release)
let last=0,frame=0,clock=0
// Milliseconds of slow frames in a row. A computer that can't keep up gets a still ribbon.
let slow=0
const still=()=>reduced.matches||slow>1500
function wake(){
 if(!frame&&!document.hidden) frame=requestAnimationFrame(draw)
}
function resize(){
 const scale=Math.min(devicePixelRatio,Math.sqrt(1500000/(innerWidth*innerHeight)))
 const width=Math.max(1,Math.round(innerWidth*scale))
 const height=Math.max(1,Math.round(innerHeight*scale))
 if(canvas.width!==width)canvas.width=width
 if(canvas.height!==height)canvas.height=height
 gl.viewport(0,0,canvas.width,canvas.height)
 gl.uniform2f(uniform("halfSize"),innerWidth/2,innerHeight/2)
 gl.uniform1f(aspect,innerWidth/innerHeight)
 last=0
 wake()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0}
 else wake()
})
function draw(ms){
 frame=0
 if(last && ms-last<15){wake();return}
 const gap=last?ms-last:16
 const dt=Math.min(.05,gap/1000)
 slow=gap>50?slow+gap:0
 last=ms
 if(!reduced.matches)clock+=dt*.25
 gl.uniform2f(pointer,x,y)
 gl.uniform2f(push,dx,dy)
 const decay=Math.exp(-dt*9)
 dx*=decay
 dy*=decay
 gl.uniform1f(time,clock)
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
 if(!still())wake()
}
reduced.addEventListener('change',wake)
addEventListener('resize',resize)
resize()
cancelAnimationFrame(frame)
draw(performance.now())
