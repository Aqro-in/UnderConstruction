(() => {
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  // 1. Dynamic copyright year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 2. Interactive discipline strip
  const pills = Array.from(document.querySelectorAll(".discipline-pill"));
  const readoutNo = document.getElementById("readout-no");
  const readoutText = document.getElementById("readout-text");

  function selectDiscipline(activePill) {
    if (!activePill) return;
    for (const pill of pills) {
      const isSelected = pill === activePill;
      pill.classList.toggle("is-active", isSelected);
      pill.setAttribute("aria-pressed", isSelected ? "true" : "false");
    }
    if (readoutNo) {
      readoutNo.textContent = activePill.dataset.no || "01";
    }
    if (readoutText) {
      readoutText.textContent = activePill.dataset.desc || "";
    }
  }

  for (const pill of pills) {
    pill.addEventListener("click", () => selectDiscipline(pill));
    pill.addEventListener("mouseenter", () => selectDiscipline(pill));
    pill.addEventListener("focus", () => selectDiscipline(pill));
  }

  // 3. Deconstructed logo pointer parallax
  const composition = document.getElementById("composition");
  const layers = composition
    ? Array.from(composition.querySelectorAll("[data-depth]")).map((el) => ({
        el,
        depth: Number(el.dataset.depth) || 0,
      }))
    : [];

  if (layers.length > 0 && !reduceMotionQuery.matches) {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (finePointer) {
      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;
      let parallaxRaf = 0;

      const tickParallax = () => {
        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;

        for (const layer of layers) {
          const dx = (currentX * layer.depth).toFixed(2);
          const dy = (currentY * layer.depth).toFixed(2);
          layer.el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        }

        if (Math.abs(targetX - currentX) > 0.0005 || Math.abs(targetY - currentY) > 0.0005) {
          parallaxRaf = window.requestAnimationFrame(tickParallax);
        } else {
          parallaxRaf = 0;
        }
      };

      window.addEventListener(
        "pointermove",
        (event) => {
          targetX = event.clientX / window.innerWidth - 0.5;
          targetY = event.clientY / window.innerHeight - 0.5;
          if (!parallaxRaf) {
            parallaxRaf = window.requestAnimationFrame(tickParallax);
          }
        },
        { passive: true },
      );
    }
  }

  // 4. AQRO Cobalt Silk WebGL Backdrop (with graceful CSS fallback)
  const canvas = document.getElementById("silk-canvas");
  if (!canvas) return;

  const gl =
    canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" }) ||
    canvas.getContext("experimental-webgl", { alpha: true, antialias: false });

  if (!gl) {
    canvas.style.display = "none";
    return;
  }

  const vertexSource = `
    attribute vec2 aPosition;
    void main() {
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
    precision highp float;
    uniform vec2 uView;
    uniform float uTime;
    uniform vec2 uPointer;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    vec2 rotateUvs(vec2 uv, float angle) {
      float c = cos(angle);
      float s = sin(angle);
      return mat2(c, -s, s, c) * uv;
    }

    vec2 bend(vec2 uv) {
      vec2 aspect = vec2(uView.x / max(uView.y, 1.0), 1.0);
      vec2 delta = (uv - uPointer) * aspect;
      float touch = exp(-dot(delta, delta) / 0.085);
      return uv - delta * touch * 0.06;
    }

    float silk(vec2 vUv) {
      vec2 uv = rotateUvs(vUv * 1.15, 0.35);
      vec2 tex = uv * 1.15;
      float t = uTime;
      tex.y += 0.03 * sin(8.0 * tex.x - t);
      return 0.6 + 0.4 * sin(
        5.0 * (tex.x + tex.y + cos(3.0 * tex.x + 5.0 * tex.y) + 0.02 * t)
        + 0.45 * sin(20.0 * (tex.x + tex.y - 0.1 * t))
      );
    }

    void main() {
      vec2 vUv = gl_FragCoord.xy / max(uView, vec2(1.0));
      vec2 coord = bend(vUv);
      float pattern = silk(coord);
      float n = clamp((pattern - 0.2) / 0.8, 0.0, 1.0);

      vec2 stepUv = 1.5 / max(uView, vec2(1.0));
      float gx = silk(coord + vec2(stepUv.x, 0.0)) - pattern;
      float gy = silk(coord + vec2(0.0, stepUv.y)) - pattern;
      vec3 normal = normalize(vec3(-gx * 24.0, -gy * 24.0, 1.0));
      vec3 toLight = normalize(vec3(-0.55, 0.70, 0.85));
      float relief = 1.0 + (dot(normal, toLight) - toLight.z) * 1.15;
      vec3 halfway = normalize(toLight + vec3(0.0, 0.0, 1.0));
      float gloss = pow(max(dot(normal, halfway), 0.0), 36.0) * smoothstep(0.28, 0.88, n);
      float crest = pow(n, 4.5);

      vec3 deepNavy = vec3(0.015, 0.105, 0.28);
      vec3 cobalt = vec3(0.118, 0.388, 0.839);
      vec3 sheen = vec3(0.733, 0.827, 1.0);

      float shade = 0.16 + 0.84 * pow(n, 1.7);
      vec3 base = mix(deepNavy, cobalt, smoothstep(0.08, 0.92, n)) * shade * relief;
      vec3 highlight = sheen * (gloss * 0.45 + crest * 0.22);
      float grain = (hash(gl_FragCoord.xy) - 0.5) * 0.025;

      vec3 color = clamp(base + highlight + grain, 0.0, 1.0);
      gl_FragColor = vec4(color, 1.0);
    }
  `;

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

  const vs = compileShader(gl.VERTEX_SHADER, vertexSource);
  const fs = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vs || !fs) {
    canvas.style.display = "none";
    return;
  }

  const program = gl.createProgram();
  if (!program) {
    canvas.style.display = "none";
    return;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    canvas.style.display = "none";
    return;
  }

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const aPosition = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(aPosition);
  gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

  const uView = gl.getUniformLocation(program, "uView");
  const uTime = gl.getUniformLocation(program, "uTime");
  const uPointer = gl.getUniformLocation(program, "uPointer");

  let pointerX = 0.65;
  let pointerY = 0.45;
  let smoothPointerX = 0.65;
  let smoothPointerY = 0.45;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const rect = canvas.getBoundingClientRect();
    const cssWidth = rect.width || window.innerWidth;
    const cssHeight = rect.height || window.innerHeight;
    const width = Math.max(1, Math.floor(cssWidth * dpr));
    const height = Math.max(1, Math.floor(cssHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(uView, width, height);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("load", resize);
  if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement);
  }
  window.addEventListener(
    "pointermove",
    (event) => {
      pointerX = event.clientX / Math.max(window.innerWidth, 1);
      pointerY = 1 - event.clientY / Math.max(window.innerHeight, 1);
    },
    { passive: true },
  );

  resize();

  let rafId = 0;
  let startTime = performance.now();

  function draw(now) {
    smoothPointerX += (pointerX - smoothPointerX) * 0.06;
    smoothPointerY += (pointerY - smoothPointerY) * 0.06;

    const elapsed = ((now - startTime) / 1000) * 0.55;
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uPointer, smoothPointerX, smoothPointerY);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function loop(now) {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    draw(now);
    rafId = window.requestAnimationFrame(loop);
  }

  if (reduceMotionQuery.matches) {
    draw(startTime);
  } else {
    rafId = window.requestAnimationFrame(loop);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !rafId && !reduceMotionQuery.matches) {
        startTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    });
  }
})();
