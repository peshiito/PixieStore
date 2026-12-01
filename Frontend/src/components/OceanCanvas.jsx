import { useEffect, useRef } from "react";

// Port del shader assets/shaders/pixie-ocean.glsl (zona profunda: rayos, burbujas que suben y partículas).
// La profundidad sigue al scroll: cuanto más bajás, más oscuro el agua.
const FRAG = `precision mediump float;
uniform vec2 R; uniform float T,A,B,S;
const vec3 LN=vec3(1.),DE=vec3(.086,.345,.482),AB=vec3(.043,.227,.333),TR=vec3(.031,.173,.259);
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float rg(vec2 p,vec2 c,float r,float w){return 1.-smoothstep(w,w*1.8,abs(length(p-c)-r));}
void main(){
  float t=T; vec2 uv=gl_FragCoord.xy/R; vec2 px=gl_FragCoord.xy/S;
  float d=mix(A,B,1.-uv.y);
  vec3 col=mix(DE,AB,smoothstep(.45,.75,d)); col=mix(col,TR,smoothstep(.75,1.,d));
  float rz=1.-smoothstep(.55,.95,d);
  float a=px.x/260.+px.y/900.; float ry=.5+.5*sin(a*3.+t*.22)*sin(a*1.7-t*.15+1.3);
  col=mix(col,LN,smoothstep(.55,1.,ry)*rz*.13);
  for(int k=0;k<2;k++){float fk=float(k);vec2 q=px/(70.+fk*50.);q.y-=t*(.32+fk*.18);q.x+=.25*sin(q.y*1.3+fk*4.);
    vec2 id=floor(q);vec2 f=fract(q)-.5;if(h1(id+fk*17.)>.8){vec2 cc=(h2(id+fk)-.5)*.5;float r=.06+.09*h1(id+5.+fk);
    float b=rg(f,cc,r,.03);float dd=1.-smoothstep(r*.25,r*.35,length(f-cc-vec2(-.35,.35)*r));col=mix(col,LN,(b*.5+dd*.65)*.8);}}
  vec2 q=px/26.;q.y+=t*.22;q.x+=.3*sin(q.y*.4+t*.2);vec2 id=floor(q);vec2 f=fract(q)-.5;float h=h1(id+9.);
  float s=(1.-smoothstep(.03,.07,length(f-(h2(id)-.5)*.6)))*step(.9,h);
  col=mix(col,LN,s*(.55+.45*sin(t*2.+h*30.))*smoothstep(.5,.9,d)*.5);
  gl_FragColor=vec4(col,1.);
}`;

export default function OceanCanvas() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["R", "T", "A", "B", "S"].map((k) => [k, gl.getUniformLocation(prog, k)]));

    let raf = 0;
    let scale = 1;
    let wide = false;
    // El agua es suave: en pantallas grandes se calcula con menos píxeles y se estira (no se nota y la PC respira).
    // Se recalcula al cambiar tamaño o densidad (p. ej. al pasar a modo celular en el navegador).
    const MAX_PX = 700000;
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      wide = w >= 900;
      scale = Math.min(window.devicePixelRatio || 1, 1.5);
      if (w * h * scale * scale > MAX_PX) scale = Math.sqrt(MAX_PX / (w * h));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (ms) => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, window.scrollY / max);
      const top = 0.42 + 0.5 * p;
      gl.uniform2f(u.R, canvas.width, canvas.height);
      gl.uniform1f(u.T, ms / 1000);
      gl.uniform1f(u.A, top);
      gl.uniform1f(u.B, top + 0.2);
      gl.uniform1f(u.S, scale);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    let last = 0;
    const loop = (ms) => {
      // en PC alcanza con 30 cuadros por segundo para un agua que se mueve lento
      if (!document.hidden && (!wide || ms - last > 32)) {
        draw(ms);
        last = ms;
      }
      raf = requestAnimationFrame(loop);
    };
    if (reduce) {
      draw(0);
      const onScroll = () => draw(0);
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      return () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        window.removeEventListener("resize", resize);
      };
    }
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="ocean-canvas" aria-hidden="true" />;
}
