// shared motion for the case-study pages (same text effects as the home page)
(() => {
  function splitWords(el, wrap) { let i = 0; const out = document.createDocumentFragment();
    [...el.childNodes].forEach((n) => { if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) out.append(" "); else out.append(wrap(document.createTextNode(p), i++)); }); else out.append(wrap(n, i++)); });
    el.textContent = ""; el.append(out); }
  const mask = (n, i) => { const o = document.createElement("span"), w = document.createElement("span"); o.className = "mw"; o.style.setProperty("--i", i); w.append(n); o.append(w); return o; };
  const blur = (n, i) => { const o = document.createElement("span"); o.className = "bw"; o.style.setProperty("--i", i); o.append(n); return o; };
  document.querySelectorAll("[data-mask]").forEach((el) => splitWords(el, mask));
  document.querySelectorAll("[data-blur]").forEach((el) => { el.style.setProperty("--d", "60ms"); splitWords(el, blur); });
  setTimeout(() => document.querySelectorAll("[data-mask], [data-blur]").forEach((el) => el.classList.add("shown")), 60);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
  else document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  // clusters illustration: points start scattered and settle into groups when the image is revealed
  const svg = document.querySelector("svg[data-clusters]");
  if (svg) {
    const NS = "http://www.w3.org/2000/svg", C = [[85, 70], [310, 65], [200, 140], [95, 215], [315, 210]], col = ["#E8DECB", "#CFA39C", "#9C9873", "#B08560", "#A09E9F"];
    let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const gauss = () => { let u = 0; while (!u) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); };
    const pts = [];
    C.forEach(([x, y], k) => {
      const e = document.createElementNS(NS, "ellipse");
      Object.entries({ cx: x, cy: y, rx: 50, ry: 36, fill: "none", stroke: col[k], "stroke-opacity": ".5", "stroke-dasharray": "3 4" }).forEach(([a, v]) => e.setAttribute(a, v));
      svg.append(e);
      for (let j = 0; j < 28; j++) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", 3.2); c.setAttribute("cx", 20 + rand() * 360); c.setAttribute("cy", 20 + rand() * 240); c.setAttribute("fill", "#EFE6D6");
        c.dataset.x = x + gauss() * 18; c.dataset.y = y + gauss() * 13; c.dataset.c = col[k];
        svg.append(c); pts.push(c);
      }
    });
    const settle = () => setTimeout(() => pts.forEach((c, i) => { c.style.transitionDelay = (i % 28) * 15 + "ms"; c.setAttribute("cx", c.dataset.x); c.setAttribute("cy", c.dataset.y); c.setAttribute("fill", c.dataset.c); }), 700);
    // start when the image's wipe-in starts (the wrapper gets .in), not on the masked svg itself
    const holder = svg.closest(".reveal") || svg;
    let done = false;
    const go = () => { if (!done && holder.classList.contains("in")) { done = true; settle(); } };
    new MutationObserver(go).observe(holder, { attributes: true, attributeFilter: ["class"] });
    go();
  }
})();
