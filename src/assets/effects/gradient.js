/* A living gradient: <section data-fx="gradient">content</section> with --fx-1 … --fx-4 in CSS. Optional: data-speed="1". Stops when out of sight, and stands still for people who asked for less motion. */
(() => {
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-fx-still');
  const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAGMENT = `precision highp float;uniform vec2 size;uniform float t;uniform vec3 c1,c2,c3,c4;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float flow(vec2 p){return noise(p)*.62+noise(p*2.1+7.3)*.27+noise(p*4.3+1.7)*.11;}
void main(){vec2 p=gl_FragCoord.xy/max(size.x,size.y)*2.1;
vec2 q=vec2(flow(p+vec2(0.,t*.11)),flow(p+vec2(5.2,1.3-t*.09)));
vec2 r=vec2(flow(p*.9+q*2.4+vec2(1.7,9.2+t*.07)),flow(p*.9+q*2.4+vec2(8.3-t*.05,2.8)));
float f=flow(p*.8+r*2.2);
vec3 c=mix(c1,c2,smoothstep(.28,.62,f));c=mix(c,c3,smoothstep(.42,.72,r.x)*.85);
float fold=smoothstep(.035,.0,abs(r.y-.5-.06*sin(q.x*9.)));c=mix(c,c4,fold*.35+smoothstep(.6,.82,q.y)*.7);
gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/90.,1.);}`;
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = color => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = '#888'; pen.fillStyle = color.trim(); pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x / 255); };

  function start(el) {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return;
    const part = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); return s; }, program = gl.createProgram();
    gl.attachShader(program, part(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, part(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
    const at = Object.fromEntries(['size', 't', 'c1', 'c2', 'c3', 'c4'].map(n => [n, gl.getUniformLocation(program, n)])), speed = Number(el.dataset.speed) || 1;
    let now = [], target = [], time = 12, last = 0, frame = 0, visible = true;
    const colors = () => { const s = getComputedStyle(el); target = [1, 2, 3, 4].map(n => rgb(s.getPropertyValue(`--fx-${n}`) || '#888')); if (!now.length || still()) now = target.map(c => [...c]); };
    const draw = () => { gl.uniform2f(at.size, canvas.width, canvas.height); gl.uniform1f(at.t, time); now.forEach((c, i) => gl.uniform3fv(at[`c${i + 1}`], c)); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    // Half the resolution and thirty pictures a second are enough for something this soft, and the phone stays cool.
    const size = () => { const k = Math.min(.5, 900 / Math.max(1, el.clientWidth)); canvas.width = Math.max(2, Math.round(el.clientWidth * k)); canvas.height = Math.max(2, Math.round(el.clientHeight * k)); gl.viewport(0, 0, canvas.width, canvas.height); draw(); };
    const step = ms => { frame = requestAnimationFrame(step); if (ms - last < 32) return; const d = Math.min(.1, (ms - last) / 1000); last = ms; time += d * speed; now.forEach((c, i) => c.forEach((v, j) => { c[j] = v + (target[i][j] - v) * Math.min(1, d * 3); })); draw(); };
    const decide = () => { cancelAnimationFrame(frame); frame = 0; if (visible && !document.hidden && !still()) { last = performance.now(); frame = requestAnimationFrame(step); } else draw(); };
    const refresh = () => { colors(); decide(); };
    canvas.className = 'fx-canvas'; canvas.setAttribute('aria-hidden', 'true'); colors(); el.prepend(canvas); size();
    new ResizeObserver(size).observe(el); new IntersectionObserver(([e]) => { visible = e.isIntersecting; decide(); }).observe(el); document.addEventListener('visibilitychange', decide); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', refresh);
    const watch = new MutationObserver(refresh); for (const x of new Set([el, document.documentElement, document.body])) watch.observe(x, { attributes: true, attributeFilter: ['style', 'class', 'data-theme', 'data-fx-still'] });
    canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frame); watch.disconnect(); canvas.remove(); });
  }
  const all = () => document.querySelectorAll('[data-fx=gradient]').forEach(start); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
