// The real count is in the HTML, so it stays readable without scripting or motion.
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      const value = Number(target.textContent);
      if (!Number.isFinite(value)) continue;

      const start = performance.now();
      const count = (time: number) => {
        const fraction = Math.min(1, Math.max(0, time - start) / 1100);
        const text = String(Math.round(value * (1 - (1 - fraction) ** 3)));
        if (target.textContent !== text) target.textContent = text;
        if (fraction < 1) requestAnimationFrame(count);
      };
      requestAnimationFrame(count);
    }
  });
  document.querySelectorAll("[data-count]").forEach(counter => observer.observe(counter));
}
