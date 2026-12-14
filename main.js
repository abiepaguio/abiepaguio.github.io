(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce;

  /* ---------- tag more elements so they animate in on scroll ---------- */
  const auto = [
    [".about-text p:not([data-blur]), .chips", "", 160],
    [".photo", "wipe", 0],
    [".job", "slide", 130],
    [".edu", "", 0],
    [".skill", "pop", 150],
    [".contact-card > *", "", 160],
  ];
  auto.forEach(([sel, kind, step]) => {
    const groups = new Map();
    document.querySelectorAll(sel).forEach((el) => {
      if (el.closest(".hero")) return;
      el.classList.add("reveal");
      if (kind) el.classList.add(kind);
      const k = groups.get(el.parentElement) || 0;
      groups.set(el.parentElement, k + 1);
      el.style.setProperty("--rd", k * step + "ms");
    });
  });

  /* ---------- reveal on scroll (replays whenever an element comes back on screen, from either direction) ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) e.target.classList.add("in");
      else if (e.boundingClientRect.top > innerHeight || e.boundingClientRect.bottom < 0) e.target.classList.remove("in"); // fully off-screen either way: rewind
    }),
    { threshold: 0.1 }
  );
  if (reduce) document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
  else document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- text motion ---------- */
  // split an element's text into word spans, keeping inline elements (em, b, .rot) whole
  function splitWords(el, wrap) {
    let i = 0;
    const out = document.createDocumentFragment();
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) out.append(" ");
          else out.append(wrap(document.createTextNode(part), i++));
        });
      } else if (node.nodeName === "BR" || (node.classList && node.classList.contains("sr"))) {
        out.append(node);
      } else {
        out.append(wrap(node, i++));
      }
    });
    el.textContent = "";
    el.append(out);
  }
  const maskWrap = (n, i) => { const o = document.createElement("span"), w = document.createElement("span"); o.className = "mw"; o.style.setProperty("--i", i); w.append(n); o.append(w); return o; };
  const blurWrap = (n, i) => { const o = document.createElement("span"); o.className = "bw"; o.style.setProperty("--i", i); o.append(n); return o; };
  document.querySelectorAll("[data-mask]").forEach((el) => splitWords(el, maskWrap));
  document.querySelectorAll("[data-blur]").forEach((el) => splitWords(el, blurWrap));

  // decode / scramble: characters flicker for a blink, then settle (kept short so headings are never unreadable)
  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  function scramble(el) {
    if (reduce || el._busy) return;
    const target = el.textContent, t0 = performance.now(), dur = 240;
    el._busy = true;
    (function frame(t) {
      const p = Math.min(1, (t - t0) / dur), fixed = Math.floor(p * target.length);
      el.textContent = [...target].map((ch, i) => (i < fixed || /[\s·/'–&.,()+]/.test(ch) ? ch : glyphs[(Math.random() * glyphs.length) | 0])).join("");
      if (p < 1) requestAnimationFrame(frame); else { el.textContent = target; el._busy = false; }
    })(t0);
  }

  // hero plays on load; everything else when it scrolls into view
  const hero = document.querySelector(".hero");
  hero.querySelector("h1").style.setProperty("--d", "0ms");
  hero.querySelector(".hero-sub").style.setProperty("--d", "60ms");
  const heroNow = hero.querySelector(".hero-now"); if (heroNow) heroNow.style.setProperty("--d", "120ms");
  const showHero = () => hero.querySelectorAll("[data-mask], [data-blur]").forEach((el) => el.classList.add("shown"));
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    setTimeout(showHero, 40);
    setTimeout(() => hero.querySelectorAll("[data-scramble]").forEach(scramble), 60);
  });
  setTimeout(showHero, 2500); // never leave the hero hidden if fonts are slow
  const textIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) {
      if (e.target.classList.contains("shown")) return;
      e.target.classList.add("shown");
      if (e.target.hasAttribute("data-scramble")) scramble(e.target);
    } else if (e.boundingClientRect.top > innerHeight || e.boundingClientRect.bottom < 0) e.target.classList.remove("shown");
  }), { threshold: 0.1 });
  if (reduce) document.querySelectorAll("[data-mask], [data-blur]").forEach((el) => el.classList.add("shown"));
  else document.querySelectorAll("[data-mask], [data-blur], [data-scramble]").forEach((el) => { if (!hero.contains(el)) textIO.observe(el); });

  // toolkit spines rise in a timed, staggered wave once the shelf is well into view
  // (same speed however fast you scroll); they sink again when the shelf drops back below the screen, so it replays
  const shelf = document.querySelector(".shelf");
  const spines = shelf ? [...shelf.querySelectorAll(".spine")] : [];
  if (shelf && !reduce) {
    spines.forEach((sp, i) => sp.style.setProperty("--sd", i * 70 + "ms"));
    shelf.classList.add("sink");
    // check the live position (observer entries can arrive late and out of order)
    const check = () => {
      const top = shelf.getBoundingClientRect().top;
      if (top < innerHeight * 0.7) shelf.classList.add("up");
      else if (top > innerHeight || shelf.getBoundingClientRect().bottom < 0) shelf.classList.remove("up");
    };
    new IntersectionObserver(check, { rootMargin: "0px 0px -30% 0px", threshold: [0, 1] }).observe(shelf);
    new IntersectionObserver(check).observe(shelf);
    check();
  }

  // rotating word in the hero subline
  const rot = document.querySelector(".rot");
  if (rot) {
    const words = [...rot.children];
    let r = 0;
    const fit = () => (rot.style.width = words[r].getBoundingClientRect().width + "px");
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
    if (!reduce) setTimeout(() => setInterval(() => {
      const cur = words[r]; r = (r + 1) % words.length; const nx = words[r];
      cur.classList.remove("on"); cur.classList.add("out");
      nx.classList.add("on");
      fit();
      setTimeout(() => { cur.style.transition = "none"; cur.classList.remove("out"); void cur.offsetWidth; cur.style.transition = ""; }, 1100);
    }, 3400), 2600);
  }

  /* ---------- hero preview: Front Runner slowly scrolls, then Reel Time ---------- */
  const frameImgs = [...document.querySelectorAll(".frame-img img")], frameName = document.querySelector(".pv-name");
  if (frameImgs.length > 1 && !reduce) {
    const names = ["Front Runner", "Reel Time"], durs = [14000, 6000];
    let c = 0;
    const step = () => {
      c = (c + 1) % frameImgs.length;
      frameImgs.forEach((im, k) => im.classList.toggle("is-on", k === c));
      frameName.textContent = names[c]; scramble(frameName);
      setTimeout(step, durs[c]);
    };
    setTimeout(step, durs[0]);
  }

  /* ---------- in-page links (tabs, nav, "See projects") glide to their section instead of jumping ---------- */
  const glideTo = (y) => {
    const y0 = scrollY, dist = y - y0;
    const dur = Math.min(1500, Math.max(800, Math.abs(dist) * 0.45));
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const html = document.documentElement, prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto"; // the CSS smooth-scroll would fight the animation
    let t0 = null, stop = false;
    const cancel = () => (stop = true);
    addEventListener("wheel", cancel, { once: true, passive: true });
    addEventListener("touchstart", cancel, { once: true, passive: true });
    (function frame(now) {
      if (t0 === null) t0 = now;
      const p = Math.min(1, (now - t0) / dur);
      if (!stop) scrollTo(0, y0 + dist * ease(p));
      if (p < 1 && !stop) requestAnimationFrame(frame);
      else { html.style.scrollBehavior = prev; removeEventListener("wheel", cancel); removeEventListener("touchstart", cancel); }
    })(performance.now());
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || reduce || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute("href").slice(1);
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    glideTo(Math.max(0, Math.min(el.getBoundingClientRect().top + scrollY - pad, document.documentElement.scrollHeight - innerHeight)));
    history.pushState(null, "", "#" + id);
    el.setAttribute("tabindex", el.getAttribute("tabindex") || "-1");
    el.focus({ preventScroll: true });
  });

  /* ---------- sticky folder tabs ---------- */
  const tabs = document.querySelector(".tabs");
  let ticking = false;
  const onScroll = () => { ticking = false; tabs.classList.toggle("stuck", tabs.getBoundingClientRect().top <= 0 && scrollY > 200); };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // active tab: the last section whose top has passed 40% of the screen
  const tabLinks = [...document.querySelectorAll(".tab")];
  const secs = tabLinks.map((l) => document.querySelector(l.getAttribute("href")));
  function setActive() {
    let k = 0;
    secs.forEach((sec, i) => { if (sec.getBoundingClientRect().top <= innerHeight * 0.4) k = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 40) k = secs.length - 1;
    tabLinks.forEach((l, i) => { l.classList.toggle("is-active", i === k); if (i === k) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current"); });
  }
  addEventListener("scroll", setActive, { passive: true });
  setActive();

  /* ---------- clusters illustration (settles when its project row opens) ---------- */
  const svg = document.querySelector(".cl-svg");
  const NS = "http://www.w3.org/2000/svg";
  const centers = [[85, 70], [310, 65], [200, 140], [95, 215], [315, 210]];
  const colors = ["#E8DECB", "#CFA39C", "#9C9873", "#B08560", "#A09E9F"];
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => { let u = 0; while (!u) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); };
  const pts = [];
  if (svg) centers.forEach(([cx, cy], k) => {
    const e = document.createElementNS(NS, "ellipse");
    Object.entries({ cx, cy, rx: 50, ry: 36, fill: "none", stroke: colors[k], "stroke-opacity": ".5", "stroke-dasharray": "3 4" }).forEach(([a, v]) => e.setAttribute(a, v));
    svg.appendChild(e);
    for (let j = 0; j < 28; j++) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", 3.2);
      c.dataset.tx = cx + gauss() * 18; c.dataset.ty = cy + gauss() * 13; c.dataset.k = k;
      c.setAttribute("cx", 20 + rand() * 360); c.setAttribute("cy", 20 + rand() * 240);
      c.setAttribute("fill", "#EFE6D6"); c.setAttribute("fill-opacity", ".6");
      svg.appendChild(c); pts.push(c);
    }
  });
  function runClusters() {
    setTimeout(() => {
      pts.forEach((c, i) => {
        c.style.transitionDelay = reduce ? "0s" : `${(i % 28) * 0.015}s`;
        c.setAttribute("cx", c.dataset.tx); c.setAttribute("cy", c.dataset.ty);
        c.setAttribute("fill", colors[c.dataset.k]); c.setAttribute("fill-opacity", ".95");
      });
      setTimeout(() => svg.classList.add("done"), reduce ? 0 : 1800);
    }, reduce ? 0 : 500);
  }

  /* ---------- projects: list + live preview ---------- */
  const slItems = [...document.querySelectorAll(".sl-item")], slPanes = [...document.querySelectorAll(".sl-pane")];
  const phone = matchMedia("(max-width: 860px)");
  function showProject(i, fromHover) {
    const pane = slPanes[i];
    if (phone.matches && !fromHover && slItems[i].classList.contains("on")) { // tap again on a phone closes it
      slItems[i].classList.remove("on"); pane.classList.remove("on"); slItems[i].setAttribute("aria-expanded", "false"); return;
    }
    slItems.forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-expanded", k === i); });
    slPanes.forEach((p, k) => p.classList.toggle("on", k === i));
    if (pane.querySelector(".cl-svg")) runClusters();
  }
  // Front Runner: clicking it makes three flat gold statuettes rise from behind the screenshot
  const frPane = document.getElementById("pane-fr");
  const osLayer = frPane && frPane.querySelector(".oscars");
  if (osLayer) {
    const fig = (st) => `<svg class="os" style="${st}" viewBox="0 0 40 120"><use href="#oscar"/></svg>`;
    osLayer.insertAdjacentHTML("beforeend",
      fig("--x:22%;--d:.12s;--s:.85;--rot:-6deg") + fig("--x:50%;--s:1.1") + fig("--x:78%;--d:.22s;--s:.85;--rot:6deg")
      + [[10,-30,.7],[32,-62,.85],[40,-18,1],[60,-74,.78],[66,-30,.95],[90,-54,1.1]].map(([x,y,d]) => `<i class="spk" style="--x:${x}%;--y:${y}px;--d:${d}s"></i>`).join(""));
  }
  function gala() {
    if (reduce || !frPane) return;
    frPane.classList.remove("gala"); void frPane.offsetWidth; frPane.classList.add("gala");
    clearTimeout(gala.t); gala.t = setTimeout(() => frPane.classList.remove("gala"), 4200);
  }
  // ...and also when the projects section scrolls into view (Front Runner is the default preview);
  // rewinds once the screenshot is fully off-screen so it replays like the other reveals
  const frShot = frPane && frPane.querySelector(".card-shot");
  if (frShot) {
    let galaSeen = false;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.6) {
        if (!galaSeen && frPane.classList.contains("on")) { galaSeen = true; setTimeout(gala, 350); }
      } else if (!e.isIntersecting) galaSeen = false;
    }, { threshold: [0, 0.6] }).observe(frShot);
  }
  let slHover = null;
  // scroll: the project whose row has reached the middle of the screen gets the panel (desktop only)
  const slList = document.querySelector(".sl");
  let spyLock = false;
  const current = () => slItems.findIndex((b) => b.classList.contains("on"));
  function spy() {
    if (spyLock || phone.matches || !slList) return;
    const r = slList.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const mid = innerHeight / 2;
    let i = 0;
    slItems.forEach((b, k) => { if (b.getBoundingClientRect().top <= mid) i = k; });
    if (i !== current()) showProject(i, true);
  }
  let unlockT = 0;
  const unlockSoon = (ms) => { clearTimeout(unlockT); unlockT = setTimeout(() => { spyLock = false; }, ms); };
  addEventListener("scroll", () => {
    if (spyLock) return unlockSoon(160); // a click is scrolling its row into place: wait until the scroll stops
    spy(); // four position reads per scroll: cheap, and switches the panel immediately
  }, { passive: true });
  // room under the list so the sticky panel stays on screen while the last rows reach the middle
  function sizeTail() {
    if (!slList) return;
    // tall panels pin a little higher on short screens so their bottom isn't cut off (never under the tab bar)
    slPanes.forEach((p) => { p.style.top = phone.matches ? "" : Math.max(64, Math.min(84, innerHeight - p.offsetHeight - 16)) + "px"; });
    const need = Math.max(...slPanes.map((p) => (parseFloat(p.style.top) || 84) + p.offsetHeight));
    const last = slItems[slItems.length - 1];
    const tail = phone.matches ? 0 : Math.max(0, need - innerHeight / 2 - last.offsetHeight / 2 + 24);
    slList.style.setProperty("--sl-tail", tail + "px");
  }
  sizeTail(); addEventListener("resize", sizeTail); addEventListener("load", sizeTail);

  slItems.forEach((b, i) => {
    b.addEventListener("click", () => {
      showProject(i);
      if (slPanes[i] === frPane && frPane.classList.contains("on")) gala();
      if (phone.matches) return;
      // bring the clicked row to the middle so scroll and click always agree; hold the spy until the scroll ends
      spyLock = true;
      unlockSoon(300); // released early if no scroll was needed
      const r = b.getBoundingClientRect();
      const y = Math.max(0, Math.min(scrollY + r.top + r.height / 2 - innerHeight / 2, document.documentElement.scrollHeight - innerHeight));
      if (reduce) scrollTo({ top: y, behavior: "instant" }); else glideTo(y);
    });
    b.addEventListener("focus", () => { if (!phone.matches) showProject(i, true); });
    // tiny hover intent so gliding across the list doesn't flick through every preview
    b.addEventListener("pointerenter", () => { if (phone.matches || !fine) return; clearTimeout(slHover); slHover = setTimeout(() => showProject(i, true), 110); });
    b.addEventListener("pointerleave", () => clearTimeout(slHover));
  });

  /* ---------- email: open the mail app as normal, and also copy the address with a small note ---------- */
  const toast = Object.assign(document.createElement("div"), { className: "toast", role: "status" });
  document.body.appendChild(toast);
  const note = (msg) => { toast.textContent = msg; toast.classList.add("show"); setTimeout(() => toast.classList.remove("show"), 2200); };
  document.querySelectorAll("[data-copy]").forEach((a) =>
    a.addEventListener("click", () => {
      const email = a.dataset.copy;
      if (navigator.clipboard) navigator.clipboard.writeText(email).then(() => note("Email copied: " + email), () => note(email));
      else note(email);
    })
  );

  /* ---------- footer: local time in Manila and New York ---------- */
  const tzEls = document.querySelectorAll("[data-tz]");
  const tick = () => tzEls.forEach((el) => {
    const t = new Intl.DateTimeFormat("en-US", { timeZone: el.dataset.tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
    el.textContent = t;
    // a tiny sun or moon: is it day or night there right now?
    const h = +t.slice(0, 2), day = h >= 6 && h < 18;
    let dn = el.nextElementSibling && el.nextElementSibling.classList.contains("dn") ? el.nextElementSibling : null;
    if (!dn) { dn = document.createElement("span"); dn.className = "dn"; el.after(dn); }
    dn.textContent = day ? "☀" : "☾";
    dn.title = day ? "Daytime there" : "Nighttime there";
    dn.classList.toggle("night", !day);
  });
  tick(); setInterval(tick, 30000);

  /* ---------- mouse only: blobs drift with the cursor, and a soft glow follows it down the page ---------- */
  if (fine) {
    // blobs follow the cursor with an eased lag; the pink ones (b1, b5) move most, the others drift
    // less and some the opposite way, so the background feels layered
    const blobs = [...hero.querySelectorAll(".blobs i")];
    const depth = [190, -70, 60, -45, 150];
    let bx = 0, by = 0, btx = 0, bty = 0, rect = null, blobRaf = 0;
    const blobStep = () => {
      bx += (btx - bx) * 0.08; by += (bty - by) * 0.08;
      blobs.forEach((b, i) => b.style.translate = `${(bx * (depth[i] ?? 40)).toFixed(1)}px ${(by * (depth[i] ?? 40)).toFixed(1)}px`);
      // stop the loop once the blobs have caught up, so nothing runs while the mouse is still
      blobRaf = Math.abs(btx - bx) + Math.abs(bty - by) > 0.001 ? requestAnimationFrame(blobStep) : 0;
    };
    const kickBlobs = () => { if (!blobRaf) blobRaf = requestAnimationFrame(blobStep); };
    hero.addEventListener("pointerenter", () => { rect = hero.getBoundingClientRect(); });
    addEventListener("scroll", () => { rect = null; }, { passive: true });
    addEventListener("resize", () => { rect = null; });
    hero.addEventListener("pointermove", (e) => {
      const r = rect || (rect = hero.getBoundingClientRect());
      btx = (e.clientX - r.left) / r.width - 0.5; bty = (e.clientY - r.top) / r.height - 0.5;
      kickBlobs();
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { btx = 0; bty = 0; kickBlobs(); });

    const glow = Object.assign(document.createElement("div"), { className: "follow" });
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);
    let tx = -999, ty = -999, x = -999, y = -999, glowRaf = 0;
    const glowStep = () => {
      // sits right on the cursor: one write per frame, only when the mouse moved
      x = tx; y = ty;
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      glowRaf = 0;
    };
    addEventListener("pointermove", (e) => {
      tx = e.clientX; ty = e.clientY;
      if (x < -900) { x = tx; y = ty; glow.classList.add("on"); }
      if (!glowRaf) glowRaf = requestAnimationFrame(glowStep);
    }, { passive: true });
    document.addEventListener("pointerleave", () => { glow.classList.remove("on"); x = -999; });
  }

  /* ---------- easter egg 1: type "oscar" anywhere ---------- */
  // the hero borrows Front Runner's oxblood and pink for a moment, and an envelope opens
  let typed = "";
  const env = document.createElement("div");
  env.className = "envelope";
  env.setAttribute("role", "dialog");
  env.setAttribute("aria-label", "A small surprise");
  env.innerHTML = '<div class="env-back"></div><div class="env-card"><span class="env-kick">The award goes to…</span><span class="env-you">you</span><span class="env-for">for finding this.</span></div><div class="env-front"></div><div class="env-flap"></div>';
  hero.appendChild(env);
  let oscarTimer;
  const closeOscar = () => { document.documentElement.classList.remove("oscar"); env.classList.remove("open"); };
  const openOscar = () => {
    clearTimeout(oscarTimer);
    document.documentElement.classList.add("oscar");
    env.classList.remove("open"); void env.offsetWidth; env.classList.add("open");
    oscarTimer = setTimeout(closeOscar, 7000);
  };
  env.addEventListener("click", closeOscar);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") return closeOscar();
    if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-5);
    if (typed === "oscar") { typed = ""; openOscar(); }
  });

  /* ---------- easter egg 2: the Past Lives note (tap on phones) ---------- */
  // tapping a poster on a phone shows its full colour (and the Past Lives note)
  document.querySelectorAll(".fav").forEach((f) => f.addEventListener("click", () => f.classList.toggle("tapped")));

  /* ---------- easter egg 3: a note for anyone who opens the developer console ---------- */
  console.log(
    "%cHi, curious one 👋%c\n\nNo framework here, just HTML, CSS and a little JavaScript.\nIf you're hiring, I'd love to talk: abigailpaguio@nyu.edu\n\nPsst: try typing “oscar” on the page.",
    "font: 600 22px Georgia, serif; color: #8F5E52;",
    "font: 13px system-ui, sans-serif; color: inherit; line-height: 1.5;"
  );

  /* ---------- bookshelf ↔ projects: click a book to see where I used it ---------- */
  const where = { fr: "Front Runner", rt: "Reel Time", au: "the model audit", cl: "store clustering", aptemiz: "Aptemiz", mcd: "McDonald's", bpi: "BPI", club: "the NYU Data Science Club", cyc: "Consult Your Community" };
  const snText = document.querySelector(".sn-text"), snClear = document.querySelector(".sn-clear");
  const snDefault = snText ? snText.textContent : "";
  const linkables = [...document.querySelectorAll(".sl-item[data-key], .job[data-key]")];
  let picked = null;
  const listOf = (names) => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  function clearPick() {
    picked = null;
    spines.forEach((sp) => sp.classList.remove("picked"));
    shelf.classList.remove("picking");
    document.body.classList.remove("filtering");
    linkables.forEach((el) => el.classList.remove("match"));
    snText.textContent = snDefault; snClear.hidden = true;
    if (spare) spare.classList.remove("tipped");
  }
  function pick(sp) {
    if (picked === sp) return clearPick();
    picked = sp;
    spines.forEach((x) => x.classList.toggle("picked", x === sp));
    shelf.classList.add("picking");
    const keys = (sp.dataset.used || "").split(" ").filter(Boolean);
    linkables.forEach((el) => el.classList.toggle("match", keys.includes(el.dataset.key)));
    document.body.classList.toggle("filtering", keys.length > 0);
    const first = slItems.findIndex((b) => keys.includes(b.dataset.key));
    if (first >= 0 && !phone.matches) showProject(first, true);
    if (keys.length) {
      snText.innerHTML = `<b>${sp.dataset.tool}</b>: used in ${listOf(keys.map((k) => where[k]))}. <a href="#work" class="sn-go">See them ↓</a>`;
    } else {
      snText.innerHTML = `<b>${sp.dataset.tool}</b>: ${sp.dataset.note || "A tool I use often."}`;
    }
    snClear.hidden = false;
  }
  spines.forEach((sp) => {
    if (!sp.dataset.tool) return;
    sp.addEventListener("click", () => pick(sp));
    sp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(sp); } });
  });
  if (snClear) snClear.addEventListener("click", clearPick);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && picked) clearPick(); });

  /* ---------- easter egg: the untitled book tips over and shows what's tucked behind it ---------- */
  const spare = shelf && shelf.querySelector(".spare");
  if (spare) {
    const tip = () => {
      if (spare.classList.contains("tipped")) return clearPick();
      clearPick();
      spare.classList.add("tipped");
      snText.innerHTML = "<b>Tucked behind it:</b> a note that says <i>hire the person who reads the whole shelf.</i>";
      snClear.hidden = false;
    };
    spare.addEventListener("click", tip);
    spare.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tip(); } });
  }

  /* ---------- easter egg: end credits roll once you've rested at the bottom of the page ---------- */
  const credits = document.querySelector(".credits");
  if (credits && !reduce) {
    let t = null;
    new IntersectionObserver(([e]) => {
      clearTimeout(t);
      if (e.intersectionRatio >= 0.9 && !credits.classList.contains("roll")) t = setTimeout(() => credits.classList.add("roll"), 1200);
      else if (e.intersectionRatio === 0) credits.classList.remove("roll"); // fully out of view: rewind so it plays again next time
    }, { threshold: [0, 0.9] }).observe(credits);
  }

  /* ---------- easter egg: click your name to see how to say it ---------- */
  const h1 = document.querySelector(".hero h1");
  if (h1) {
    const say = Object.assign(document.createElement("div"), { className: "say", role: "status" });
    say.innerHTML = '<span class="say-l">pronounced <i>PAG-yoh</i>,</span><span class="say-l">but friends call me <i>Abie</i></span>';
    h1.parentElement.append(say); // last child, so the hero's nth-child entrance delays are unchanged
    h1.tabIndex = 0;
    h1.setAttribute("aria-label", "Abigail Paguio. Click to hear how to say it");
    let sayT = null;
    // sit just right of the name's last word, centred on it, so the tagline below stays readable
    const place = () => {
      const box = h1.parentElement.getBoundingClientRect();
      const words = h1.querySelectorAll(".mw"), last = (words[words.length - 1] || h1).getBoundingClientRect();
      say.style.left = last.right - box.left + 14 + "px";
      say.style.top = last.top - box.top + last.height / 2 - say.offsetHeight / 2 + "px";
    };
    const hide = () => { say.classList.remove("on"); clearTimeout(sayT); };
    const toggle = () => {
      if (say.classList.contains("on")) return hide();
      place(); say.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(hide, 4000);
    };
    h1.addEventListener("click", toggle);
    h1.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
    addEventListener("resize", () => { if (say.classList.contains("on")) place(); });
  }

  /* ---------- skills ↔ bookshelf: hovering a skill lights up the tools behind it ---------- */
  document.querySelectorAll(".skill[data-group]").forEach((sk) => {
    const on = () => { shelf.classList.add("lighting"); spines.forEach((sp) => sp.classList.toggle("lit", (sp.dataset.group || "").split(" ").includes(sk.dataset.group))); sk.classList.add("lit"); };
    const off = () => { shelf.classList.remove("lighting"); spines.forEach((sp) => sp.classList.remove("lit")); sk.classList.remove("lit"); };
    sk.addEventListener("pointerenter", on); sk.addEventListener("pointerleave", off);
    sk.addEventListener("focus", on); sk.addEventListener("blur", off);
    sk.addEventListener("click", () => (sk.classList.contains("lit") ? off() : on())); // tap on phones
  });
})();
