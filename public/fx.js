// Quotely motion: reveals, count-ups, hero story, confetti. Plain JS, no libraries, no AI.
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---- staggered reveal on scroll -------------------------------------------
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  $$("[data-reveal]").forEach((el, i) => {
    if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", (i % 8) * 70 + "ms");
    reduce ? el.classList.add("in") : io.observe(el);
  });

  // ---- count-up numbers -----------------------------------------------------
  const inr = (n, cur = "INR") => {
    try { return new Intl.NumberFormat("en-IN", { style: "currency", currency: cur, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n); }
    catch { return cur + " " + Math.round(n); }
  };
  function countUp(el, to, { money = false, cur, ms = 1100 } = {}) {
    if (reduce) { el.textContent = money ? inr(to, cur) : to; return; }
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3), v = to * e;
      el.textContent = money ? inr(p < 1 ? Math.round(v) : to, cur) : Math.round(v);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  $$("[data-count]").forEach((el) => countUp(el, parseFloat(el.dataset.count) || 0, { money: el.dataset.money === "1", cur: el.dataset.cur }));
  window.QFX = { countUp, inr };

  // ---- confetti -------------------------------------------------------------
  function confetti(x = innerWidth / 2, y = innerHeight / 3, n = 120) {
    if (reduce) return;
    const c = document.createElement("canvas");
    c.className = "confetti"; c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio;
    document.body.appendChild(c);
    const g = c.getContext("2d"); g.scale(devicePixelRatio, devicePixelRatio);
    const cols = ["#B9F12F", "#F2F0E9", "#0B3048", "#7fb3d1", "#ffffff"];
    const ps = Array.from({ length: n }, () => ({
      x, y, vx: (Math.random() - 0.5) * 14, vy: Math.random() * -13 - 3,
      r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4,
      c: cols[(Math.random() * cols.length) | 0], life: 0,
    }));
    let f = 0;
    (function tick() {
      g.clearRect(0, 0, innerWidth, innerHeight);
      ps.forEach((p) => {
        p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c;
        g.globalAlpha = Math.max(0, 1 - f / 120); g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore();
      });
      if (++f < 130) requestAnimationFrame(tick); else c.remove();
    })();
  }
  window.QFX.confetti = confetti;

  // ---- hero spotlight follows the cursor ------------------------------------
  const hero = $(".hero-wrap");
  if (hero && !reduce) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
      hero.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
    });
  }

  // ---- hero story: Claude types → quote builds → viewed → signed ------------
  const story = $(".story");
  async function runStory() {
    const typed = $("#typed", story), qtot = $("#qtotal", story), lis = $$(".li", story);
    const msg = "Quote Riya at Bloom Cafe: 5-page site, logo refresh, 20 menu photos. 3 weeks.";
    while (true) {
      story.className = "story";
      typed.textContent = ""; qtot.textContent = "₹0";
      lis.forEach((l) => l.classList.remove("on"));
      await sleep(500);
      story.classList.add("s-typing");
      for (const ch of msg) { typed.textContent += ch; await sleep(28 + Math.random() * 30); }
      await sleep(350);
      story.classList.add("s-think"); await sleep(1100);
      story.classList.add("s-card"); await sleep(500);
      for (const l of lis) { l.classList.add("on"); await sleep(320); }
      countUp(qtot, 87320, { money: true, ms: 900 }); await sleep(1300);
      story.classList.add("s-viewed"); await sleep(1500);
      story.classList.add("s-signed");
      const r = $("#stamp", story).getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2, 90);
      await sleep(3800);
      story.classList.add("s-out"); await sleep(700);
    }
  }
  if (story) {
    if (reduce) story.className = "story s-typing s-think s-card s-viewed s-signed static";
    else runStory();
  }

  // ---- client page: celebrate a fresh acceptance -----------------------------
  if ($(".just-accepted")) setTimeout(() => confetti(innerWidth / 2, innerHeight * 0.45, 160), 250);

  // ---- buttons: ripple ---------------------------------------------------------
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".btn"); if (!b || reduce) return;
    const r = b.getBoundingClientRect(), s = document.createElement("span");
    s.className = "ripple"; s.style.left = e.clientX - r.left + "px"; s.style.top = e.clientY - r.top + "px";
    b.appendChild(s); setTimeout(() => s.remove(), 600);
  });
})();
