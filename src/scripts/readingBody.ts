const article = document.querySelector<HTMLElement>(".reading-grid article")!;
const progress = document.querySelector<HTMLElement>(".reading-progress")!;
const outline = document.querySelector<HTMLDetailsElement>(".reading-outline");
const mobile = matchMedia("(max-width: 1024px)");
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const backdrop = document.querySelector<HTMLElement>(".post-backdrop img");
const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".reading-outline a"));
const sections = links.map(link => document.getElementById(link.getAttribute("href")!.slice(1)));

if (outline) {
  const setExpanded = () => { outline.open = !mobile.matches; };
  setExpanded();
  mobile.addEventListener("change", setExpanded);
  outline.addEventListener("click", event => {
    if (mobile.matches && (event.target as Element).closest("a")) outline.open = false;
  });
}

let active: HTMLAnchorElement | undefined;
let frame = 0;

function updateReading() {
  frame = 0;
  const length = document.documentElement.scrollHeight - innerHeight;
  const y = Math.max(0, scrollY);
  const fraction = length > 0 ? Math.min(1, y / length) : 1;
  progress.style.transform = `scaleX(${fraction})`;
  if (backdrop) {
    const offset = Math.min(y, innerHeight);
    backdrop.style.transform = motion.matches
      ? `translateY(${offset * .25}px) scale(${1.2 + offset * .0003})`
      : "";
  }
  if (!outline?.open) return;

  let current;
  for (const [i, section] of sections.entries()) {
    if (!section) continue;
    if (section.getBoundingClientRect().top > 130) break;
    current = links[i];
  }
  if (current === active) return;
  active?.removeAttribute("aria-current");
  active = current;
  if (!active) return;
  active.setAttribute("aria-current", "location");

  // Keep the current entry visible without moving the document itself.
  if (!mobile.matches && outline.scrollHeight > outline.clientHeight) {
    const item = active.getBoundingClientRect();
    const box = outline.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      outline.scrollTop += item.top - box.top - box.height / 2;
    }
  }
}

function scheduleUpdate() {
  if (!frame) frame = requestAnimationFrame(updateReading);
}
window.addEventListener("scroll", scheduleUpdate, { passive: true });
window.addEventListener("resize", scheduleUpdate);
motion.addEventListener("change", scheduleUpdate);
outline?.addEventListener("toggle", scheduleUpdate);
new ResizeObserver(scheduleUpdate).observe(document.body);
scheduleUpdate();

const toolbar = document.querySelector<HTMLTemplateElement>("#reading-code-bar")!;
for (const pre of article.querySelectorAll("pre")) {
  const code = pre.querySelector("code");
  if (!code) continue;
  const wrapper = document.createElement("div");
  wrapper.className = "reading-code";
  wrapper.append(toolbar.content.cloneNode(true));
  wrapper.querySelector(".code-lang")!.textContent = pre.dataset.language || "text";
  const button = wrapper.querySelector("button")!;
  const label = button.textContent;
  let reset: number;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent || "");
      button.textContent = button.dataset.copied!;
    } catch {
      // Clipboard access may be unavailable on HTTP or blocked by permissions.
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      button.textContent = button.dataset.selected!;
    }
    window.clearTimeout(reset);
    reset = window.setTimeout(() => { button.textContent = label; }, 2000);
  });
  pre.before(wrapper);
  wrapper.append(pre);
}

const viewer = document.querySelector<HTMLDialogElement>(".image-viewer")!;
const preview = viewer.querySelector("img")!;
if (typeof viewer.showModal === "function") {
  for (const image of article.querySelectorAll("img")) {
    if (image.closest("a,button")) continue;
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-haspopup", "dialog");
    image.setAttribute("aria-label", image.alt || viewer.getAttribute("aria-label")!);
    const enlarge = () => {
      preview.src = image.currentSrc || image.src;
      preview.alt = image.alt;
      viewer.showModal();
    };
    image.addEventListener("click", enlarge);
    image.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        enlarge();
      }
    });
  }
  viewer.addEventListener("click", () => viewer.close());
}

export {};
