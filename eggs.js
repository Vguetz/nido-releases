// Four eggs in one WebGL2 shader: an egg is a solid of revolution, so each pixel's normal and
// shell marking come straight from its outline. Markings: Seebohm, Eggs of British Birds, pl. 25 (1896).
export async function eggs(canvas, list) {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  if (!gl) throw new Error("no WebGL2");
  const vs = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
  const fs = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform float dpr;uniform sampler2D T[4];uniform vec4 A[4];uniform vec4 B[4];
const float PI=3.14159265;
// half-width of the egg along its axis, y from -1 (blunt) to 1 (pointed)
float prof(float y){return .62*sqrt(max(0.,1.-y*y))*(1.-.21*y-.05*y*y);}
float dprof(float y){return (prof(y+.004)-prof(y-.004))/.008;}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 tex(int i,vec2 u,vec2 dx,vec2 dy){if(i==0)return textureGrad(T[0],u,dx,dy).rgb;if(i==1)return textureGrad(T[1],u,dx,dy).rgb;if(i==2)return textureGrad(T[2],u,dx,dy).rgb;return textureGrad(T[3],u,dx,dy).rgb;}
float box(vec3 r,vec3 d,vec3 u,vec2 s,float b){vec3 x=normalize(cross(u,d)),y=cross(d,x);float z=dot(r,d);if(z<=0.)return 0.;vec2 q=abs(vec2(dot(r,x),dot(r,y))/z)-s;return smoothstep(b,-b,max(q.x,q.y));}
void main(){
 vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
 vec3 c=vec3(0);float al=0.;
 for(int i=0;i<4;i++){
  vec4 a=A[i],b=B[i]; if(b.z<=0.)continue;
  vec2 d=(px/dpr-a.xy)/a.z;float ca=cos(a.w),sa=sin(a.w);
  vec2 q=vec2(d.x*ca+d.y*sa,-(-d.x*sa+d.y*ca));
  // the shadow it throws on whatever is behind
  vec2 e=d-vec2(.07,.10);vec2 qe=vec2(e.x*ca+e.y*sa,-(-e.x*sa+e.y*ca));
  float sd=length(vec2(qe.x/.64,qe.y))-1.;float sh=b.y*smoothstep(.22,-.30,sd);
  c*=1.-sh;al=al+(1.-al)*sh;
  if(abs(q.y)>=1.2)continue;
  float y=clamp(q.y,-.9995,.9995);float r=prof(y);
  float slope=dprof(y);float dist=(abs(q.x)-r)/sqrt(1.+slope*slope);
  if(abs(q.y)>.97)dist=max(dist,abs(q.y)-.9995);
  float m=clamp(.5-dist*a.z*dpr,0.,1.);if(m<=0.)continue;
  float x=clamp(q.x,-r*.9995,r*.9995);float z=sqrt(max(r*r-x*x,1e-6));
  vec3 n=normalize(vec3(x,-r*slope,z));
  float ph=atan(x,z)+b.x;
  vec2 uv=vec2(ph/radians(208.)+.25,.5-y*.5);
  float k=1./(a.z*dpr);vec2 dx=vec2(k/max(z,.05)/radians(208.),0.),dy=vec2(0.,k*.5);
  vec3 t=pow(tex(i,uv,dx,dy),vec3(2.2));
  // fine pores of the shell
  vec2 g=vec2(ph*r*95.,y*95.);float e0=vn(g),e1=vn(g+vec2(.6,0)),e2=vn(g+vec2(0,.6));
  n=normalize(n+vec3(e0-e1,e0-e2,0.)*.05);
  // back to the screen's axes
  vec3 N=normalize(vec3(n.x*ca+n.y*sa,-(n.x*sa-n.y*ca),n.z));N=vec3(n.x*ca+(-n.y)*(-sa),0.,n.z);
  vec2 w=vec2(n.x*ca-(-n.y)*sa,n.x*sa+(-n.y)*ca);N=normalize(vec3(w.x,-w.y,n.z));
  vec3 L=normalize(vec3(-.55,.72,.55));float kd=max(0.,(dot(N,L)+.18)/1.18);
  vec3 L2=normalize(vec3(.95,-.1,.15));float fl=max(0.,dot(N,L2));
  float sky=.5+.5*N.y;
  vec3 col=t*(pow(kd,1.7)*2.05*vec3(1.,.97,.93)+sky*.15*vec3(.85,.93,1.)+fl*.30*vec3(.75,.86,1.)+.03);
  vec3 V=vec3(0,0,1);vec3 rf=reflect(-V,N);float fr=.035+.965*pow(1.-max(n.z,0.),5.);
  float so=box(rf,normalize(vec3(-.62,.62,.5)),vec3(0,1,0),vec2(.34,.52),.30);
  float rim=box(rf,normalize(vec3(.98,.12,-.05)),vec3(0,1,0),vec2(.16,.9),.22);
  col+=so*(.055+fr*.5)*vec3(1.,.98,.95)+rim*fr*.9*vec3(.85,.93,1.);
  col*=mix(1.,smoothstep(-.1,.55,z/.62),.35);
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));
  c=c*(1.-m)+col*m;al=al*(1.-m)+m;
 }
 o=vec4(c,al);}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(P, "p"), 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(P, n);
  await Promise.all(list.map(async (e, i) => { const im = new Image(); im.src = e.src; await im.decode(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }));
  gl.uniform1iv(U("T"), [0, 1, 2, 3]);
  const uR = U("R"), uD = U("dpr"), uA = U("A"), uB = U("B");
  return (eggs) => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    // a big screen at 2x is too many pixels to shade on a laptop: keep them under about 3 million
    const dpr = Math.min(2, devicePixelRatio, Math.sqrt(3e6 / (w * h)));
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
    gl.uniform2f(uR, cw, ch); gl.uniform1f(uD, cw / w);
    gl.uniform4fv(uA, eggs.flatMap((e) => [e.x, e.y, e.s, e.tilt])); gl.uniform4fv(uB, eggs.flatMap((e) => [e.rot, e.shadow, e.on, 0]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
