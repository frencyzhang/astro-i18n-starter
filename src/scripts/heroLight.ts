// The background and the text mask share a light source, in different coordinate spaces.
export function initHeroLight(hero: HTMLElement) {
  const title = hero.querySelector<HTMLElement>(".hero-stage")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0, height = 0, left = 0, top = 0;
  let x = .3, y = .32;
  let targetX = x, targetY = y;
  let lastMove = -Infinity;
  let lastFrame = 0;
  let frame = 0;
  let visible = false;

  function paint() {
    hero.style.setProperty("--light-x", `${width * x}px`);
    hero.style.setProperty("--light-y", `${height * y}px`);
    title.style.setProperty("--title-x", `${width * x - left}px`);
    title.style.setProperty("--title-y", `${height * y - top}px`);
  }

  function measure() {
    const area = hero.getBoundingClientRect();
    const heading = title.getBoundingClientRect();
    width = area.width;
    height = area.height;
    left = heading.left - area.left;
    top = heading.top - area.top;
    paint();
  }

  function animate(now: number) {
    if (now - lastMove > 2500) {
      targetX = .36 + .26 * Math.sin(now * .00037);
      targetY = .32 + .14 * Math.sin(now * .00049);
    }
    const step = 1 - Math.exp(-Math.min(now - lastFrame, 64) / 200);
    lastFrame = now;
    x += (targetX - x) * step;
    y += (targetY - y) * step;
    paint();
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    if (visible && !reduced.matches) frame = requestAnimationFrame(animate);
  }

  hero.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    const area = hero.getBoundingClientRect();
    targetX = (event.clientX - area.left) / area.width;
    targetY = (event.clientY - area.top) / area.height;
    lastMove = performance.now();
    if (reduced.matches) {
      x = targetX;
      y = targetY;
      paint();
    }
  });

  const resize = new ResizeObserver(measure);
  resize.observe(hero);
  resize.observe(title);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(hero);
  reduced.addEventListener("change", syncMotion);
}
