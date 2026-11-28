/* ══════════════════════════════════════════════════════════════
   Procedural night sky — WebGL fragment shader.
   FBM volumetric-style cloud bands drifting slowly, a glowing
   crescent moon upper-right, twinkling hash stars. Cursor parallax
   eases the whole sky. Pauses off-screen; static frame on reduced motion.
   ══════════════════════════════════════════════════════════════ */
(function () {
  const canvas = document.getElementById('sky');
  if (!canvas) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let gl;
  try { gl = canvas.getContext('webgl', { antialias: false, alpha: true }); } catch (e) { gl = null; }
  if (!gl) { canvas.remove(); return; } // CSS poster remains

  const VERT = `
    attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

  const FRAG = `
    precision mediump float;
    uniform vec2 u_res; uniform float u_t; uniform vec2 u_mouse;

    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p){
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + 17.3; a *= 0.52; }
      return v;
    }

    void main(){
      /* subtle cursor parallax on the whole sky */
      vec2 uv = (gl_FragCoord.xy - u_mouse * 0.03 * u_res) / u_res;
      vec2 asp = vec2(u_res.x / u_res.y, 1.0);

      /* night gradient — deep indigo base, lifted horizon */
      vec3 top = vec3(0.045, 0.055, 0.135);
      vec3 mid = vec3(0.075, 0.09, 0.21);
      vec3 hor = vec3(0.13, 0.14, 0.30);
      vec3 col = mix(hor, mid, smoothstep(0.0, 0.55, uv.y));
      col = mix(col, top, smoothstep(0.45, 1.0, uv.y));

      /* stars — two densities, twinkle */
      vec2 sp = uv * asp;
      float s1 = hash(floor(sp * 220.0));
      float star = smoothstep(0.997, 1.0, s1);
      float tw = 0.55 + 0.45 * sin(u_t * (1.5 + s1 * 3.0) + s1 * 40.0);
      col += star * tw * vec3(0.9, 0.92, 1.0) * 0.85;
      float s2 = smoothstep(0.9992, 1.0, hash(floor(sp * 90.0) + 7.0));
      col += s2 * (0.6 + 0.4 * sin(u_t * 2.2 + s2 * 25.0)) * vec3(1.0, 0.97, 0.9);

      /* moon — upper right, warm glow disc + halo (higher on portrait) */
      float portrait = step(u_res.x, u_res.y);
      vec2 mp = mix(vec2(0.74 * asp.x, 0.78), vec2(0.82 * asp.x, 0.88), portrait);
      float md = distance(sp, mp);
      float disc = smoothstep(0.055, 0.048, md);
      float crater = fbm(sp * 40.0) * 0.12;
      vec3 moonCol = vec3(0.96, 0.90, 0.78) - crater;
      float halo = exp(-md * 6.5) * 0.5;
      col += halo * vec3(0.85, 0.80, 0.66);
      col = mix(col, moonCol, disc);

      /* clouds — two fbm bands drifting at different speeds */
      float c1 = fbm(vec2(uv.x * asp.x * 1.6 + u_t * 0.012, uv.y * 2.6 - u_t * 0.004));
      float c2 = fbm(vec2(uv.x * asp.x * 3.2 - u_t * 0.02, uv.y * 5.0 + 3.7));
      float cloud = smoothstep(0.46, 0.78, c1 * 0.72 + c2 * 0.38);
      cloud *= smoothstep(1.05, 0.35, uv.y);            /* fade near zenith */
      vec3 cloudCol = mix(vec3(0.10, 0.11, 0.24), vec3(0.42, 0.40, 0.55), exp(-md * 2.2));
      col = mix(col, cloudCol, cloud * 0.5);

      /* subtle vignette */
      float vig = smoothstep(1.25, 0.45, distance(uv, vec2(0.5, 0.45)));
      col *= mix(0.72, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }`;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) { canvas.remove(); return; }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uT = gl.getUniformLocation(prog, 'u_t');
  const uMouse = gl.getUniformLocation(prog, 'u_mouse');

  /* cursor parallax: normalized -1..1, eased */
  let mx = 0, my = 0, tx = 0, ty = 0;
  if (!reduced) {
    window.addEventListener('pointermove', (e) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  let visible = true, raf = null, start = performance.now();
  const io = new IntersectionObserver((en) => {
    visible = en[0].isIntersecting;
    if (visible && raf === null && !reduced) raf = requestAnimationFrame(tick);
  }, { threshold: 0.02 });
  io.observe(canvas);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const w = canvas.clientWidth * dpr, h = canvas.clientHeight * dpr;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function frame(t) {
    resize();
    mx += (tx - mx) * 0.04;   // ease toward cursor target
    my += (ty - my) * 0.04;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uT, t);
    gl.uniform2f(uMouse, mx, -my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now) {
    if (!visible) { raf = null; return; }
    frame((now - start) / 1000);
    raf = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', () => { if (reduced) frame(40); });

  if (reduced) frame(40);           // single static frame
  else raf = requestAnimationFrame(tick);
})();
