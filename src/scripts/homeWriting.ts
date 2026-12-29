function initWriting(section: HTMLElement) {
  const filters = section.querySelector<HTMLElement>(".seg")!;
  const buttons = Array.from(filters.querySelectorAll("button"));
  const layout = section.querySelector<HTMLElement>(".bl-split")!;
  const articles = Array.from(layout.querySelectorAll("article"));
  const stage = layout.querySelector<HTMLElement>(".stage")!;
  const covers = stage.querySelector(".stage-frame")!.children;
  const counter = stage.querySelector(".stage-n")!;
  const progress = stage.querySelector<HTMLElement>(".stage-bar i")!;
  const total = stage.querySelector(".stage-of")!;
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const number = (value: number) => String(value).padStart(2, "0");
  let selected = buttons[0];
  let featured = articles[0];
  let rows = articles.slice(1);
  let current: HTMLElement | undefined;

  // Every card keeps its original number. Only the progress bar counts the filtered list.
  function activate(row: HTMLElement | undefined) {
    if (!row || current === row) return;
    current?.classList.remove("act");
    current = row;
    row.classList.add("act");
    const index = articles.indexOf(row);
    const position = rows.indexOf(row) + 1;
    stage.querySelector(".on")?.classList.remove("on");
    covers[index - 1].classList.add("on");
    counter.textContent = number(index + 1);
    total.textContent = `${number(position)} / ${number(rows.length)}`;
    progress.style.transform = `scaleX(${position / rows.length})`;
    if (motion.matches) counter.animate([{ opacity: 0, transform: "translateY(16px)" }, {}], { duration: 550 });
  }

  // Read the visible rows at most once per frame, even on touch scroll.
  let frame = 0;
  function syncScroll() {
    frame = 0;
    if (!rows.length) return;
    const bounds = layout.getBoundingClientRect();
    if (bounds.top > innerHeight || bounds.bottom < 0) return;
    // Paging back to a focused article won't fire another focusin event.
    const focused = layout.querySelector(".post a:focus-visible")?.closest<HTMLElement>(".post");
    if (focused) {
      const rect = focused.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < innerHeight) {
        activate(focused);
        return;
      }
    }
    const target = innerHeight * .5;
    const row = rows.find(el => el.getBoundingClientRect().bottom >= target);
    activate(row ?? rows.at(-1));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(syncScroll);
  }

  function moveIndicator() {
    filters.style.setProperty("--left", selected.offsetLeft + "px");
    filters.style.setProperty("--top", selected.offsetTop + "px");
    filters.style.setProperty("--width", selected.offsetWidth + "px");
  }

  function filter(button: HTMLButtonElement) {
    selected.setAttribute("aria-pressed", "false");
    selected = button;
    selected.setAttribute("aria-pressed", "true");
    moveIndicator();
    const visible = articles.filter(el => !button.value || el.dataset.category === button.value);
    featured = visible[0];
    rows = visible.slice(1);
    for (const article of articles) {
      article.hidden = !visible.includes(article);
      article.classList.toggle("feat", article === featured);
      article.classList.toggle("post", article !== featured);
      article.classList.remove("act");
    }
    current = undefined;
    stage.hidden = !rows.length;
    layout.style.setProperty("--rows", String(rows.length));
    activate(rows[0]);
  }

  if (!articles.length) return;
  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (button === selected) return;
      filter(button);
      if (filters.scrollWidth > filters.clientWidth) {
        filters.scrollTo({
          left: button.offsetLeft + (button.offsetWidth - filters.clientWidth) / 2,
          behavior: motion.matches ? "smooth" : "instant",
        });
      }
      if (motion.matches) {
        layout.animate([{ opacity: 0, filter: "blur(6px)", transform: "translateY(24px)" }, {}], {
          duration: 700, easing: "cubic-bezier(.2,.8,.2,1)",
        });
      }
    });
  }

  // Scroll can generate pointerenter on a stationary cursor. Only real movement takes over.
  let lastX = -1, lastY = -1;
  section.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || (lastX === event.clientX && lastY === event.clientY)) return;
    lastX = event.clientX;
    lastY = event.clientY;
    const article = (event.target as Element).closest("article");
    if (!article) return;
    if (article !== featured) {
      activate(article);
    } else if (motion.matches) {
      const rect = featured.getBoundingClientRect();
      const x = (lastX - rect.left) / rect.width;
      const y = (lastY - rect.top) / rect.height;
      featured.style.setProperty("--tilt", `rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 10}deg)`);
      featured.style.setProperty("--gloss", `${x * 100}% ${y * 100}%`);
    }
  });
  for (const article of articles) {
    article.addEventListener("focusin", () => { if (article !== featured) activate(article); });
    article.addEventListener("pointerleave", () => article.style.removeProperty("--tilt"));
  }

  filters.hidden = buttons.length <= 1;
  filter(selected);
  layout.classList.add("enhanced");
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  const observer = new ResizeObserver(moveIndicator);
  for (const button of buttons) observer.observe(button);
  observer.observe(filters);
  schedule();
}

const blog = document.querySelector<HTMLElement>("#blog");
if (blog) initWriting(blog);
