// The static links remain a readable catalogue without JavaScript.
export function initShelf(root: HTMLElement) {
  const volumes = [...root.querySelectorAll<HTMLAnchorElement>(".volume")];
  if (!volumes.length) return;
  const rail = root.querySelector<HTMLElement>(".rail")!;
  const topics = root.querySelectorAll<HTMLButtonElement>(".topics button");
  const languageLinks = document.querySelectorAll<HTMLAnchorElement>(".site-header a.lang-pill");
  const notes = root.querySelectorAll<HTMLElement>(".note");
  const stage = root.querySelector<HTMLElement>(".stage")!;
  const previews = root.querySelector<HTMLElement>(".previews")!;
  const back = root.querySelector<HTMLButtonElement>(".back")!;
  const openButton = root.querySelector<HTMLButtonElement>(".open")!;
  const counter = root.querySelector<HTMLElement>(".folio b")!;
  const announcement = root.querySelector<HTMLElement>("[aria-live]")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const count = volumes.length;
  const wrap = (i: number) => (i + count) % count;
  let index = 0;
  let showAll = true;
  let returnTo: HTMLElement = openButton;
  let start: PointerEvent | undefined;
  let swiped = false;
  let jumpAnimation: Animation | undefined;

  // A plain slug opens the preview. A shelf fragment transfers only the selection.
  const selectionPrefix = "shelf=";
  function syncLanguageLinks() {
    const slug = volumes[index].dataset.slug!;
    const hash = !previews.hidden ? slug : showAll ? "" : selectionPrefix + slug;
    languageLinks.forEach(link => { link.hash = hash; });
  }

  function rememberSelection() {
    const shelf = volumes[index].dataset.slug;
    history.replaceState({ ...history.state, shelf, all: showAll }, "", location.pathname + location.search);
  }

  // Arrange the nearest neighbours on each side without cloning books at the seam.
  function layout(animate = false) {
    const { clientWidth: width, clientHeight: height } = rail;
    if (!height) return;
    const thickness = Math.max(44, Math.round(height * 0.15));
    const gap = Math.max(4, Math.round(height * 0.018));
    const half = height * Number(volumes[index].style.getPropertyValue("--ratio")) / 2;
    const edge = half + height * 0.054; // clearance for the tilted cover
    root.style.setProperty("--thickness", thickness + "px");

    volumes.forEach((volume, i) => {
      const slot = wrap(i - index + Math.floor(count / 2)) - Math.floor(count / 2);
      const x = slot === 0 ? -half : slot < 0
        ? -edge - thickness + (slot + 1) * (thickness + gap)
        : edge + (slot - 1) * (thickness + gap);
      const shift = slot - Number(volume.dataset.slot);
      const crossedSeam = shift > count / 2 || shift <= -count / 2;
      volume.classList.toggle("instant", !animate || crossedSeam);
      volume.dataset.slot = String(slot);
      volume.style.setProperty("--offset", x + "px");
      volume.style.zIndex = String(slot === 0 ? count + 1 : slot < 0 ? count + slot : slot);
      volume.classList.toggle("left", slot < 0);
      volume.classList.toggle("chosen", slot === 0);
      volume.inert = slot !== 0 && (x + thickness <= -width / 2 || x >= width / 2);
      volume.tabIndex = slot === 0 ? 0 : -1;
      const title = volume.dataset.title!;
      volume.setAttribute("aria-label", slot === 0 ? root.dataset.openLabel + " · " + title : title);
    });
  }

  function select(next: number, all = false, restoring = false) {
    if (!previews.hidden) return;
    const focused = rail.contains(document.activeElement);
    const steps = wrap(next - index);
    const distance = Math.min(steps, count - steps);
    index = wrap(next);
    showAll = all;
    const current = volumes[index];
    const topic = all ? "all" : current.dataset.topic;
    topics.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.topic === topic)));

    // On long jumps, moving individual books across the seam would leave a gap.
    const animate = !restoring && !reducedMotion.matches;
    const jump = distance > 3 || (distance > 1 && current.inert);
    jumpAnimation?.cancel();
    layout(animate && !jump);
    if (animate && jump) {
      const offset = steps <= count / 2 ? 14 : -14;
      jumpAnimation = rail.animate(
        { opacity: [.72, 1], transform: [`translateX(${offset}px)`, "translateX(0)"] },
        { duration: 240, easing: "ease-out" },
      );
    }

    if (!restoring) rememberSelection();
    syncLanguageLinks();
    counter.textContent = String(index + 1).padStart(2, "0");
    announcement.textContent = `${index + 1} / ${count} · ${current.dataset.title}`;
    if (focused) current.focus({ preventScroll: true });
  }

  function showPreview(open: boolean, animate = true) {
    start = undefined;
    swiped = false;
    jumpAnimation?.cancel();
    const volume = volumes[index];
    const note = notes[index];
    const portrait = note.querySelector<HTMLElement>(".portrait");
    const from = (open ? volume : portrait)?.getBoundingClientRect();
    if (open) returnTo = document.activeElement === openButton ? openButton : volume;

    stage.hidden = open;
    back.hidden = previews.hidden = !open;
    notes.forEach(item => { item.hidden = !open || item !== note; });
    root.classList.toggle("reading", open);
    syncLanguageLinks();
    if (!open) layout();
    window.scrollTo({ top: 0, behavior: "instant" });
    (open ? back : returnTo).focus({ preventScroll: true });

    if (!animate || reducedMotion.matches || !from || !portrait) return;
    const target = open ? portrait : volume.querySelector<HTMLElement>(".lift")!;
    const to = target.getBoundingClientRect();
    const x = from.left - to.left + (from.width - to.width) / 2;
    const y = from.top - to.top + (from.height - to.height) / 2;
    const timing = { duration: 420, easing: "cubic-bezier(.22,.74,.24,1)" };
    target.animate([
      { transform: `translate(${x}px,${y}px) scale(${from.height / to.height}) rotate(${open ? -4 : 6}deg)` },
      { transform: open ? "rotate(2deg)" : "none" },
    ], timing);
    if (open) note.querySelector(".leaf")?.animate({ opacity: [0, 1] }, timing);
  }

  // A preview owns one history entry, so Back closes it without losing the selection.
  function open() {
    if (!previews.hidden) return;
    const slug = volumes[index].dataset.slug;
    history.pushState({ ...history.state, preview: true }, "", "#" + slug);
    showPreview(true);
  }

  function restore() {
    const hash = location.hash.slice(1);
    const selectionOnly = hash.startsWith(selectionPrefix);
    const slug = selectionOnly ? hash.slice(selectionPrefix.length) : hash || history.state?.shelf;
    const i = volumes.findIndex(v => v.dataset.slug === slug);
    if (!previews.hidden) showPreview(false);
    select(Math.max(0, i), i < 0 || (i === 0 && history.state?.all === true), true);
    if (selectionOnly) rememberSelection();
    else if (i >= 0 && hash) showPreview(true, false);
  }

  function close() {
    if (history.state?.preview) history.back();
    else {
      rememberSelection();
      showPreview(false);
    }
  }

  topics.forEach(button => button.addEventListener("click", () => {
    const topic = button.dataset.topic;
    select(topic === "all" ? 0 : volumes.findIndex(v => v.dataset.topic === topic), topic === "all");
  }));
  root.querySelectorAll<HTMLButtonElement>("[data-step]").forEach(button => {
    button.addEventListener("click", () => select(index + Number(button.dataset.step)));
  });
  openButton.addEventListener("click", open);
  back.addEventListener("click", close);
  document.addEventListener("keydown", event => {
    if (event.target !== document.body && !root.contains(event.target as Node)) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (!previews.hidden) {
      if (event.key === "Escape") close();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      select(index + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });

  // Preserve vertical page scrolling, pinch zoom and modified clicks on the real links.
  rail.addEventListener("pointerdown", event => {
    if (event.isPrimary && event.button === 0) {
      start = event;
      swiped = false;
    }
  });
  rail.addEventListener("dragstart", event => event.preventDefault());
  rail.addEventListener("pointercancel", () => { start = undefined; });
  window.addEventListener("pointerup", event => {
    if (stage.hidden || !start || event.pointerId !== start.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = undefined;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      swiped = true;
      select(index - Math.sign(dx));
    }
  });
  volumes.forEach((volume, i) => {
    volume.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (swiped && event.detail) return;
      if (i === index) open();
      else select(i);
    });
  });
  window.addEventListener("popstate", restore);
  root.classList.add("ready");
  restore();
  new ResizeObserver(() => layout()).observe(rail);
}
