// Read the ink of the site's own typeface once per layout, not once per frame.
function sampleName(text: string, font: string, spacing: number) {
  const mask = document.createElement("canvas");
  const ctx = mask.getContext("2d")!;
  ctx.font = font;
  const ink = ctx.measureText(text);
  mask.width = Math.ceil(ink.actualBoundingBoxRight + ink.actualBoundingBoxLeft) + 2;
  mask.height = Math.ceil(ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent) + 2;
  ctx.font = font;
  ctx.fillText(text, 1 + ink.actualBoundingBoxLeft, 1 + ink.actualBoundingBoxAscent);
  const { data } = ctx.getImageData(0, 0, mask.width, mask.height);
  const samples = [];
  for (let y = 0; y < mask.height; y += spacing) {
    for (let x = 0; x < mask.width; x += spacing) {
      const px = Math.floor(x + Math.random() * spacing * .67);
      const py = Math.floor(y + Math.random() * spacing * .67);
      if (px < mask.width && py < mask.height && data[(py * mask.width + px) * 4 + 3] > 100) {
        samples.push({ x: px - mask.width / 2, y: py - mask.height / 2 });
      }
    }
  }
  return samples;
}

export function initWind(hero: HTMLElement) {
  const label = hero.querySelector<HTMLElement>(".wind-name")!;
  const copy = hero.querySelector<HTMLElement>(".hero-copy")!;
  const text = label.dataset.mark!;
  const canvas = hero.querySelector("canvas")!;
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cursor = { x: 0, y: 0, active: false };
  let width = 0, height = 0, radius = 0, weight = 0;
  let visible = false, frame = 0, previous = 0;
  let particles: { x: number; y: number; homeX: number; homeY: number; vx: number; vy: number }[] = [];
  let streaks: { x: number; y: number; speed: number }[] = [];
  let paint: CanvasGradient;

  function palette() {
    const style = getComputedStyle(hero);
    paint = ctx.createLinearGradient(0, 0, width, 0);
    paint.addColorStop(0, style.getPropertyValue("--a1"));
    paint.addColorStop(.49, style.getPropertyValue("--a2"));
    paint.addColorStop(.76, style.getPropertyValue("--wind-mid"));
    paint.addColorStop(.82, style.getPropertyValue("--a3"));
    if (reduced.matches) draw(0);
  }

  function layout() {
    const box = hero.getBoundingClientRect();
    hero.style.setProperty("--copy-h", copy.offsetHeight + 72 + "px");
    const bounds = label.getBoundingClientRect();
    const style = getComputedStyle(label);
    const fontSize = parseFloat(style.fontSize);
    const mobile = box.width <= 760;
    const spacing = Math.max(2.4, fontSize / (text.length > 2 ? 44 : 80));
    const samples = sampleName(text, `900 ${fontSize}px ${style.fontFamily}`, spacing);
    if (!samples.length) return;
    const enter = !particles.length && !reduced.matches;
    width = box.width;
    height = box.height;
    const scale = Math.min(2, window.devicePixelRatio);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.lineCap = "round";
    radius = mobile ? 64 : 116;
    weight = mobile ? 1.5 : 2;
    const cx = bounds.left + bounds.width / 2 - box.left + width * .007;
    const cy = bounds.top + bounds.height / 2 - box.top;
    particles = samples.map(point => {
      const homeX = cx + point.x, homeY = cy + point.y;
      return {
        homeX, homeY, x: enter ? homeX - Math.random() * width : homeX,
        y: enter ? homeY + (Math.random() - .5) * height : homeY, vx: 0, vy: 0,
      };
    });
    streaks = Array.from({ length: Math.min(360, Math.ceil(width * height / 3600)) }, () => ({
      x: Math.random() * width, y: Math.random() * height, speed: .6 + Math.random(),
    }));
    palette();
    label.style.visibility = "hidden";
    sync();
  }

  function draw(now: number) {
    if (!particles.length) return;
    const dt = reduced.matches ? 0 : Math.min(2, (now - previous) / 16.67);
    previous = now;
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = paint;
    ctx.globalAlpha = .44;
    ctx.lineWidth = .75;
    ctx.beginPath();
    for (const s of streaks) {
      const angle = .62 * Math.sin(s.y * .005 + s.x * .002 + now * .00035);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      s.x += dx * s.speed * dt;
      s.y += dy * s.speed * dt;
      if (s.x > width + 15) s.x = -15;
      if (s.y < -15) s.y = height;
      if (s.y > height + 15) s.y = 0;
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + dx * 13, s.y + dy * 13);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = weight;
    ctx.beginPath();
    const drag = Math.pow(.79, dt);
    const breeze = dt ? Math.sin(now * .0014) : 0;
    for (const p of particles) {
      let x = p.homeX, y = p.homeY;
      let tailX = 0, tailY = 0;
      if (dt) {
        // Displace the rest position out to the edge of the pointer, then spring back.
        if (cursor.active) {
          const dx = x - cursor.x, dy = y - cursor.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < radius) {
            const depth = 1 - distance / radius;
            const wave = Math.sin(p.homeX * .7 + p.homeY + now * .005);
            const push = (radius - distance + depth * wave * 7) / Math.max(1, distance);
            x += dx * push;
            y += dy * push;
            const tail = depth * (10 + 4 * wave) / Math.max(1, distance);
            tailX = dx * tail;
            tailY = dy * tail;
          }
        }
        p.vx = (p.vx + (x - p.x) * .063 * dt) * drag;
        p.vy = (p.vy + (y - p.y) * .063 * dt) * drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        x = p.x + breeze * Math.sin(p.y * .04);
        y = p.y;
      }
      ctx.moveTo(x, y);
      ctx.lineTo(
        x + .55 + tailX + Math.max(-18, Math.min(18, p.vx * 1.4)),
        y + tailY + Math.max(-18, Math.min(18, p.vy * 1.4)),
      );
    }
    ctx.stroke();
    if (visible && !reduced.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) {
      previous = performance.now() - 16;
      draw(performance.now());
    }
  }

  function point(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    cursor.x = event.clientX - rect.left;
    cursor.y = event.clientY - rect.top;
    cursor.active = true;
  }
  const leave = () => { cursor.active = false; };
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerdown", point);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointercancel", leave);
  canvas.addEventListener("pointerup", event => { if (event.pointerType !== "mouse") leave(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) leave();
    sync();
  }).observe(hero);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", layout);
  new MutationObserver(palette).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.fonts.load(`900 120px ${getComputedStyle(label).fontFamily}`, text).then(() => {
    const resize = new ResizeObserver(layout);
    resize.observe(hero);
    resize.observe(copy);
  }).catch(() => { /* The gradient text is already visible without a canvas. */ });
}
