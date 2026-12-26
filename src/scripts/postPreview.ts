// Reuse each row's inline image. Only its transform changes while the pointer moves.
const floating = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
let current: HTMLElement | null = null;
let frame = 0;
let x = 0, y = 0, targetX = 0, targetY = 0;
let width = 0, height = 0, right = true;

function hide() {
  current?.classList.remove("is-on");
  current = null;
  cancelAnimationFrame(frame);
  frame = 0;
}

function follow() {
  frame = 0;
  if (!current) return;
  const dx = targetX - x;
  const dy = targetY - y;
  const moving = Math.abs(dx) + Math.abs(dy) > .25;
  x = moving ? x + dx * .18 : targetX;
  y = moving ? y + dy * .18 : targetY;
  const tilt = moving ? Math.max(-6, Math.min(6, dx * .08)) : 0;
  current.style.setProperty("--preview-position", `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`);
  if (moving) frame = requestAnimationFrame(follow);
}

// Scrolling with Tab can fire pointerenter and even pointermove in WebKit.
// Track the pointer outside the list too, so scrolling under it cannot open a cover.
let lastX = -1, lastY = -1;
document.addEventListener("pointermove", (event) => {
  if (!floating.matches || event.pointerType === "touch") return;
  if (event.clientX === lastX && event.clientY === lastY) return;
  lastX = event.clientX;
  lastY = event.clientY;

  if (!(event.target instanceof Element)) return;
  const cover = event.target.closest(".post-row")?.querySelector("figure");
  if (!cover) return;
  const entering = current !== cover;
  if (entering) {
    const image = cover.querySelector("img");
    if (!image) return;
    hide();
    current = cover;
    width = cover.offsetWidth;
    height = cover.offsetHeight;
    image.loading = "eager";
    image.decode().then(() => {
      if (current === cover) cover.classList.add("is-on");
    }).catch(() => {}); // A missing cover should leave the text link usable.
  }

  // Flip at the viewport edge and keep a gap even during fast direction changes.
  const fitsRight = event.clientX + width + 48 <= document.documentElement.clientWidth;
  targetX = event.clientX + (fitsRight ? 28 : -width - 28);
  targetY = Math.max(20, Math.min(innerHeight - height - 20, event.clientY - height / 2));
  if (entering || right !== fitsRight) x = targetX;
  if (entering) y = targetY;
  right = fitsRight;
  x = right ? Math.max(x, targetX - 10) : Math.min(x, targetX + 10);
  if (!frame) frame = requestAnimationFrame(follow);
});

floating.addEventListener("change", hide);
window.addEventListener("resize", hide);
window.addEventListener("blur", hide);
window.addEventListener("pagehide", hide);
window.addEventListener("keydown", hide);

// Keep the server-rendered covers inline if the preview script cannot run.
for (const row of document.querySelectorAll(".post-row")) {
  row.addEventListener("pointerleave", hide);
  row.addEventListener("pointercancel", hide);
  row.querySelector("figure")?.classList.add("float-cover");
}
