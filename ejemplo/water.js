// =====================================================================
//  AGUA EN MOVIMIENTO de los iconos de inicio (v8, aprobado 13/12/2026)
//  Al pasar el ratón o tocar: toda el agua ondula, con cáusticas, rayos
//  de luz, reflejos y un ligero balanceo. Sin burbujas.
//  Usa WebGL; si el dispositivo no lo tiene, se ve la imagen fija.
//  Respeta "reducir movimiento" del sistema.
// =====================================================================

const VS = 'attribute vec2 a;varying vec2 uv;void main(){uv=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS = `precision mediump float;
uniform sampler2D img;uniform float t,amp,surf,k;varying vec2 uv;
void main(){
  vec2 p=uv;
  vec3 c0=texture2D(img,p).rgb;
  float lum=dot(c0,vec3(.299,.587,.114));
  float below=smoothstep(surf-.02,surf+.03,p.y);
  float waterUp=smoothstep(.55,.75,lum)*smoothstep(.10,.20,c0.b-c0.r)*(1.-below);
  float m=max(below,waterUp)*amp;
  vec2 off;
  off.x=.010*sin(p.y*34.+t*2.4+sin(p.x*8.+t*1.5)*1.6)+.005*sin(p.y*80.-t*3.4+p.x*16.);
  off.y=.007*sin(p.x*26.+t*2.1+p.y*14.)+.003*sin(p.x*64.-t*2.9);
  off*=mix(.55,1.,below)*k;
  vec2 q=clamp(p+off*m,.003,.997);
  vec3 col=texture2D(img,q).rgb;
  float depth=clamp((p.y-surf)/(1.-surf),0.,1.);
  vec2 cp=p*vec2(9.,11.);vec2 i=cp;float v=0.;
  for(int n=0;n<3;n++){float tt=t*.55*(1.-(3.5/float(n+1)));
    i=cp+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
    v+=1./length(vec2(cp.x/(sin(i.x+tt)/.006),cp.y/(cos(i.y+tt)/.006)));}
  v/=3.;v=1.17-pow(v,1.4);float caus=clamp(pow(abs(v),8.),0.,1.);
  col+=caus*.20*below*(1.-depth*.5)*amp;
  float r=.5+.5*sin((p.x-p.y*.32)*26.+t*1.1+sin(p.x*6.+t*.6)*1.4);r=pow(r,7.);
  col+=vec3(.85,.95,1.)*r*.14*below*(1.-depth*.7)*amp;
  float g=sin(p.x*58.+t*3.2+sin(p.y*36.+t)*2.)*sin(p.y*95.-t*2.6+p.x*22.);
  col+=smoothstep(.72,1.,g)*.38*max(waterUp,(1.-depth)*below*.35)*amp;
  float wy=surf+.006*sin(p.x*18.+t*2.3);
  float line=exp(-pow((p.y-wy)/.009,2.))*(.45+.55*sin(p.x*11.-t*2.6));
  col+=max(line,0.)*.40*amp*step(.05,surf);
  gl_FragColor=vec4(col,1.);
}`;

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let live = []; // contextos WebGL activos (se liberan al cambiar de pantalla)

/** Libera los contextos de la pantalla anterior */
export function releaseWater() {
  live.forEach((gl) => { try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} });
  live = [];
}

/** Prepara una tarjeta: <a class="wtile" data-surf data-k><div class="wpic"><img><canvas></div>… */
export function bindWater(card) {
  const img = card.querySelector('img');
  const cv = card.querySelector('canvas');
  let gl = null; let U = {}; let ready = false;
  let amp = 0; let target = 0; let running = false; let last = 0; const t0 = performance.now();

  function setup() {
    if (ready || reduce()) return ready;
    if (!img.complete || !img.naturalWidth) return false;
    gl = cv.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) return false;
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; return false; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); } catch { gl = null; return false; }
    ['t', 'amp', 'surf', 'k'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
    gl.uniform1f(U.surf, (+card.dataset.surf || 0) / 100);
    gl.uniform1f(U.k, +(card.dataset.k || 1));
    gl.viewport(0, 0, cv.width, cv.height);
    live.push(gl);
    ready = true;
    return true;
  }
  function frame(now) {
    if (!gl || gl.isContextLost()) { running = false; card.classList.remove('play'); return; }
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    amp += (target - amp) * Math.min(1, dt * 2.2);
    gl.uniform1f(U.t, (now - t0) / 1000); gl.uniform1f(U.amp, amp);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (target > 0 || amp > 0.01) requestAnimationFrame(frame);
    else { running = false; card.classList.remove('gl'); }
  }
  card.setPlay = (on) => {
    card.classList.toggle('play', on);
    target = on ? 1 : 0;
    if (on && !running && setup()) { card.classList.add('gl'); running = true; last = performance.now(); requestAnimationFrame(frame); }
  };
  card.playFor = (ms) => { card.setPlay(true); clearTimeout(card._t); card._t = setTimeout(() => card.setPlay(false), ms); };
}
