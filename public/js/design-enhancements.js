(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const revealTargets = document.querySelectorAll("h1, h2, h3, .section-heading, .item-card, .report-band, .dashboard-list");

  if (!reducedMotion.matches) {
    revealTargets.forEach((element, index) => {
      if (element.hasAttribute("data-rev")) return;
      element.setAttribute("data-rev", "");
      element.style.setProperty("--d", Math.min(index * 35, 350) + "ms");
    });

    if ("IntersectionObserver" in window) {
      const revealObserver = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          currentObserver.unobserve(entry.target);
        });
      }, { threshold: .12 });
      document.querySelectorAll("[data-rev]").forEach(element => revealObserver.observe(element));
    } else {
      document.querySelectorAll("[data-rev]").forEach(element => element.classList.add("is-revealed"));
    }
  }

  const canvas = document.getElementById("lightRaysCanvas");
  if (!canvas || reducedMotion.matches) return;

  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power"
  });
  if (!gl) return;

  const vertexSource = [
    "attribute vec2 a_position;",
    "void main() {",
    "  gl_Position = vec4(a_position, 0.0, 1.0);",
    "}"
  ].join("\n");
  const fragmentSource = [
    "precision mediump float;",
    "uniform vec2 u_resolution;",
    "uniform vec2 u_mouse;",
    "uniform float u_time;",
    "void main() {",
    "  vec2 uv = gl_FragCoord.xy / u_resolution;",
    "  float aspect = u_resolution.x / u_resolution.y;",
    "  float sourceX = 0.5 + (u_mouse.x - 0.5) * 0.12;",
    "  float sourceY = 1.08;",
    "  vec2 rayPoint = vec2((uv.x - sourceX) * aspect, sourceY - uv.y);",
    "  float angle = atan(rayPoint.x, max(rayPoint.y, 0.001));",
    "  float spread = 1.0 - smoothstep(0.22, 1.03, abs(angle));",
    "  float pattern = 0.5 + 0.5 * sin(angle * 25.0 + sin(uv.y * 4.0 + u_time * 0.22) * 0.45);",
    "  float beam = pow(max(pattern, 0.0), 13.0);",
    "  float haze = exp(-abs(angle) * 2.4) * 0.2;",
    "  float distanceFade = 0.3 + 0.7 * (1.0 - smoothstep(0.08, 1.05, length(rayPoint)));",
    "  float alpha = (beam * 0.2 + haze) * spread * distanceFade;",
    "  vec3 crimson = vec3(0.94, 0.12, 0.23);",
    "  gl_FragColor = vec4(crimson, alpha);",
    "}"
  ].join("\n");

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertexShader || !fragmentShader) return;

  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  const vertices = gl.createBuffer();
  if (!vertices) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const position = gl.getAttribLocation(program, "a_position");
  const resolution = gl.getUniformLocation(program, "u_resolution");
  const mouse = gl.getUniformLocation(program, "u_mouse");
  const time = gl.getUniformLocation(program, "u_time");
  const pointer = { x: 0.5, y: 0.5 };
  let frame = 0;
  let lastFrame = 0;
  let visible = true;
  let width = 0;
  let height = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.round(rect.width * pixelRatio));
    height = Math.max(1, Math.round(rect.height * pixelRatio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function draw(now) {
    if (!visible || document.hidden) {
      frame = 0;
      return;
    }
    frame = window.requestAnimationFrame(draw);
    if (now - lastFrame < 32) return;
    lastFrame = now;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(resolution, width, height);
    gl.uniform2f(mouse, pointer.x, pointer.y);
    gl.uniform1f(time, now * 0.001);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function start() {
    resize();
    if (visible && !document.hidden && !frame) frame = window.requestAnimationFrame(draw);
  }

  function stop() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  }

  const hero = canvas.closest(".hero");
  const heroObserver = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => {
        visible = entries.some(entry => entry.isIntersecting);
        if (visible) start();
        else stop();
      }, { threshold: 0 })
    : null;
  if (heroObserver && hero) heroObserver.observe(hero);

  if ("ResizeObserver" in window) new ResizeObserver(start).observe(canvas);
  else window.addEventListener("resize", start, { passive: true });

  hero?.addEventListener("pointermove", event => {
    const bounds = canvas.getBoundingClientRect();
    pointer.x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    pointer.y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    stop();
  });
  start();
})();
