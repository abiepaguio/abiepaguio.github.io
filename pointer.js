// Custom pointer: a small blush dot that opens into a labelled pill over buttons.
// Mouse/trackpad only; the normal cursor stays on touch screens and for reduced motion.
(() => {
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduce) return;

  const css = document.createElement("style");
  css.textContent = `
    body, a, button { cursor: none; }
    .pt-pill { position: fixed; left: 0; top: 0; z-index: 300; pointer-events: none; will-change: transform;
      display: flex; align-items: center; justify-content: center; height: 12px; min-width: 12px; margin: -6px 0 0 -6px; padding: 0; border-radius: 99px;
      background: #CFA39C; color: #24231F; font: 600 12px/1 "Instrument Sans", system-ui, sans-serif; letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; overflow: hidden;
      transition: height .35s cubic-bezier(.2,.7,.1,1), padding .35s cubic-bezier(.2,.7,.1,1), margin .35s cubic-bezier(.2,.7,.1,1), opacity .3s; }
    .pt-pill span { display: block; max-width: 0; opacity: 0; transition: opacity .15s, max-width .35s cubic-bezier(.2,.7,.1,1); }
    .pt-pill.on { height: 30px; margin: -15px 0 0 12px; padding: 0 14px; }
    .pt-pill.on span { max-width: 160px; opacity: 1; transition: opacity .2s .1s, max-width .35s cubic-bezier(.2,.7,.1,1); }
    .pt-pill.hide { opacity: 0; }
  `;
  document.head.appendChild(css);

  const pill = document.createElement("div");
  pill.className = "pt-pill";
  pill.setAttribute("aria-hidden", "true");
  pill.innerHTML = "<span></span>";
  document.body.appendChild(pill);
  const txt = pill.firstChild;

  // what the pill says over different buttons
  const labelFor = (el) => {
    if (!el) return "";
    const href = el.getAttribute("href") || "";
    if (href.startsWith("mailto:")) return "Say hi";
    if (href.endsWith(".pdf")) return "Résumé";
    if (href.startsWith("case-")) return "Read";
    if (href.startsWith("http")) return "Visit";
    if (href.startsWith("#")) return "Go";
    return "Open";
  };

  let x = -99, y = -99, btn = null, raf = 0;
  // the dot is the cursor, so it sits exactly on the pointer; one write per frame, only when the mouse moved
  const draw = () => {
    raf = 0;
    pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const t = labelFor(btn);
    if (t && txt.textContent !== t) txt.textContent = t;
    pill.classList.toggle("on", !!t);
  };
  // only buttons and button-style links open the label (pill buttons, Resume, chips, "Live site ↗", "Email me →")
  addEventListener("pointermove", (e) => {
    x = e.clientX; y = e.clientY; btn = e.target.closest(".btn, .tn-cta, .chip, .link");
    pill.classList.remove("hide");
    if (!raf) raf = requestAnimationFrame(draw);
  }, { passive: true });
  document.addEventListener("pointerleave", () => pill.classList.add("hide"));
})();
