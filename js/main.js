/* ==========================================================================
   TrueSpace4U — site behaviour (no dependencies)
   ========================================================================== */

/**
 * Lead form settings.
 * leadEndpoint: URL that accepts a JSON POST of the lead. Leave empty until
 * the backend exists: leads are then kept in this browser's localStorage
 * (key "ts_leads") so the full flow can be tested end to end.
 */
window.TRUESPACE_CONFIG = Object.assign({
  leadEndpoint: "",
}, window.TRUESPACE_CONFIG || {});

(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Year ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Header shadow ---------- */
  const header = $(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const menuBtn = $(".menu-btn");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    document.body.classList.toggle("no-scroll", open);
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  };
  if (menuBtn) {
    menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
    $$(".mobile-nav a, .mobile-nav button").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px 12% 0px", threshold: 0 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  /* ---------- Counters ---------- */
  const counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window && !reduceMotion) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1200;
        const tick = (t) => {
          const p = Math.min(1, (t - t0) / dur);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        co.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => co.observe(el));
  }

  /* ---------- Hero slider ---------- */
  const hero = $(".hero");
  if (hero) {
    const slides = $$(".hero-slide", hero);
    const dots = $$(".hero-dots button", hero);
    const label = $("[data-hero-label]", hero);
    const DURATION = 6500;
    let index = 0, timer = null, paused = false;

    const go = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => s.classList.toggle("active", n === index));
      dots.forEach((d, n) => { d.classList.toggle("active", n === index); d.setAttribute("aria-selected", String(n === index)); });
      if (label) label.textContent = slides[index].dataset.label || "";
      restart();
    };
    const restart = () => {
      clearTimeout(timer);
      if (!paused && !reduceMotion && slides.length > 1) timer = setTimeout(() => go(index + 1), DURATION);
    };
    dots.forEach((d, n) => d.addEventListener("click", () => go(n)));
    // Hold the slideshow while someone is filling in the booking form.
    const heroForm = $("#hero-form");
    if (heroForm) {
      heroForm.addEventListener("focusin", () => { paused = true; clearTimeout(timer); });
      heroForm.addEventListener("focusout", (e) => { if (!heroForm.contains(e.relatedTarget)) { paused = false; restart(); } });
    }
    document.addEventListener("visibilitychange", () => (document.hidden ? clearTimeout(timer) : restart()));
    restart();
  }

  /* ---------- Services list: swap photo on hover/focus ---------- */
  const rows = $$(".service-row");
  if (rows.length) {
    const pics = $$(".services-media img");
    const activate = (i) => {
      rows.forEach((r, n) => r.classList.toggle("active", n === i));
      pics.forEach((p, n) => p.classList.toggle("active", n === i));
    };
    rows.forEach((r, i) => {
      r.addEventListener("mouseenter", () => activate(i));
      r.addEventListener("focus", () => activate(i));
    });
  }

  /* ---------- Style explorer ---------- */
  const tabs = $$(".style-tabs [role=tab]");
  if (tabs.length) {
    const panels = $$(".style-panel");
    const imgs = $$(".style-img");
    const select = (i) => {
      tabs.forEach((t, n) => { t.setAttribute("aria-selected", String(n === i)); t.tabIndex = n === i ? 0 : -1; });
      panels.forEach((p, n) => p.classList.toggle("active", n === i));
      imgs.forEach((p, n) => p.classList.toggle("active", n === i));
      const cta = $("[data-style-cta]");
      if (cta) cta.dataset.openLead = "style-" + tabs[i].textContent.trim().toLowerCase().replace(/\s+/g, "-");
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(i));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        tabs[n].focus(); select(n);
      });
    });
    select(0);
  }

  /* ---------- Price estimator ---------- */
  // Indicative bands in ₹ lakh for the Essential tier. TODO(client): replace with real rates.
  const PRICE = {
    home: { "1bhk": [3.2, 4.5], "2bhk": [5, 7], "3bhk": [7, 9.5], "4bhk": [9.5, 13] },
    kitchen: { straight: [1.4, 2], l: [1.8, 2.6], u: [2.4, 3.3], island: [2.9, 4] },
    wardrobe: { unit: [0.55, 0.8] },
  };
  const TIER = { essential: 1, premium: 1.4, luxe: 2.1 };
  const LABELS = {
    scope: { home: "Full home", kitchen: "Modular kitchen", wardrobe: "Wardrobes" },
    q2: { home: "Size of your home", kitchen: "Kitchen layout", wardrobe: "How many wardrobes?" },
    tier: { essential: "Essential finish", premium: "Premium finish", luxe: "Luxe finish" },
  };
  const est = $("#estimator");
  let estimateText = "";
  if (est) {
    const state = { scope: "home", home: "2bhk", kitchen: "l", wardrobe: "2", tier: "premium" };
    const amountEl = $("[data-est-amount]", est);
    const summaryEl = $("[data-est-summary]", est);
    const q2El = $("[data-est-q2]", est);

    const fmt = (lakh) => {
      if (lakh < 1) return (Math.round(lakh * 100) * 1000).toLocaleString("en-IN");
      return (Math.round(lakh * 10) / 10).toFixed(1);
    };
    const render = () => {
      let range;
      if (state.scope === "home") range = PRICE.home[state.home];
      else if (state.scope === "kitchen") range = PRICE.kitchen[state.kitchen];
      else range = PRICE.wardrobe.unit.map((v) => v * +state.wardrobe);
      const m = TIER[state.tier];
      const lo = range[0] * m, hi = range[1] * m;
      const unitLakh = hi >= 1;
      amountEl.innerHTML = unitLakh
        ? `₹${fmt(lo)} – ${fmt(hi)} <small>lakh</small>`
        : `₹${fmt(lo)} – ${fmt(hi)}`;

      const chip = $(`.est-group[data-est="${state.scope}"] [aria-pressed="true"]`, est);
      const detail = chip ? chip.firstChild.textContent.trim() : "";
      const summary = `${LABELS.scope[state.scope]} · ${detail} · ${LABELS.tier[state.tier]}`;
      summaryEl.textContent = summary;
      q2El.textContent = LABELS.q2[state.scope];
      $$(".est-group", est).forEach((g) => g.classList.toggle("active", g.dataset.est === state.scope));
      estimateText = `${summary} — ${amountEl.textContent.trim()}`;
    };

    $$(".chips[data-est]", est).forEach((group) => {
      group.addEventListener("click", (e) => {
        const chip = e.target.closest(".chip");
        if (!chip) return;
        $$(".chip", group).forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        state[group.dataset.est] = chip.dataset.value;
        render();
      });
    });
    render();
  }

  /* ---------- Reviews slider ---------- */
  const track = $(".review-track");
  if (track) {
    let ri = 0;
    const cards = $$(".review", track);
    const perView = () => (window.innerWidth <= 680 ? 1 : 2);
    const move = () => {
      const max = Math.max(0, cards.length - perView());
      ri = Math.max(0, Math.min(ri, max));
      const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 20;
      track.style.transform = `translateX(${-ri * (cards[0].offsetWidth + gap)}px)`;
    };
    const step = (d) => {
      const max = Math.max(0, cards.length - perView());
      ri = ri + d > max ? 0 : ri + d < 0 ? max : ri + d;
      move();
    };
    const p = $("[data-review-prev]"), n = $("[data-review-next]");
    p && p.addEventListener("click", () => step(-1));
    n && n.addEventListener("click", () => step(1));
    window.addEventListener("resize", move);
  }

  /* ---------- Lead modal ---------- */
  const modal = $("#lead-modal");
  let lastFocus = null;
  let modalSource = "modal";
  const openModal = (source) => {
    if (!modal) return;
    modalSource = source || "modal";
    lastFocus = document.activeElement;
    const card = $(".form-card", modal);
    card.classList.remove("is-sent");
    const sub = $("[data-modal-sub]", modal);
    if (sub) {
      sub.textContent = source === "estimator" && estimateText
        ? `Your estimate: ${estimateText}. Share your details for an exact, itemised quote.`
        : "Share your details and our designer will call you within 24 hours.";
    }
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    setTimeout(() => { const f = $("input[name=name]", modal); f && f.focus(); }, 60);
  };
  const closeModal = () => {
    if (!modal || !modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    lastFocus && lastFocus.focus && lastFocus.focus();
  };
  $$("[data-open-lead]").forEach((el) =>
    el.addEventListener("click", (e) => { e.preventDefault(); openModal(el.dataset.openLead); })
  );
  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", closeModal));
  if (modal) {
    modal.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const f = $$("button, input, a[href]", modal).filter((x) => x.offsetParent !== null && !x.classList.contains("hp"));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- Lead forms: validation + submit ---------- */
  const normalisePhone = (raw) => {
    let d = String(raw || "").replace(/\D/g, "");
    if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
    if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
    return d;
  };
  const validators = {
    name: (v) => v.trim().length >= 2 && /^[\p{L} .'-]+$/u.test(v.trim()),
    phone: (v) => /^[6-9]\d{9}$/.test(normalisePhone(v)),
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  };
  const checkField = (input) => {
    const ok = validators[input.name] ? validators[input.name](input.value) : true;
    const field = input.closest(".field");
    field && field.classList.toggle("invalid", !ok);
    input.setAttribute("aria-invalid", String(!ok));
    return ok;
  };

  const saveLocally = (lead) => {
    try {
      const all = JSON.parse(localStorage.getItem("ts_leads") || "[]");
      all.push(lead);
      localStorage.setItem("ts_leads", JSON.stringify(all));
    } catch (_) { /* storage unavailable: ignore */ }
  };

  const submitLead = async (lead) => {
    const url = window.TRUESPACE_CONFIG.leadEndpoint;
    if (!url) {
      saveLocally(lead);
      console.info("[TrueSpace4U] Lead captured locally (no endpoint configured yet):", lead);
      await new Promise((r) => setTimeout(r, 600));
      return;
    }
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lead),
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  };

  $$(".lead-form").forEach((form) => {
    const inputs = $$("input[name=name], input[name=phone], input[name=email]", form);
    inputs.forEach((input) => {
      input.addEventListener("blur", () => input.value && checkField(input));
      input.addEventListener("input", () => {
        if (input.name === "phone") input.value = input.value.replace(/[^\d+\s-]/g, "");
        if (input.closest(".field").classList.contains("invalid")) checkField(input);
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = $(".form-status", form);
      status.classList.remove("show");
      const results = inputs.map(checkField);
      if (results.includes(false)) {
        const bad = inputs[results.indexOf(false)];
        bad && bad.focus();
        return;
      }
      // Honeypot: bots fill hidden fields; quietly pretend success.
      const hp = $("input[name=company]", form);
      const card = form.closest(".form-card");
      const name = form.elements.name.value.trim();
      const showSuccess = () => {
        const first = name.split(/\s+/)[0];
        $$("[data-name]", card).forEach((el) => (el.textContent = first));
        card.classList.add("is-sent");
        form.reset();
        $$(".field", form).forEach((f) => f.classList.remove("invalid"));
      };
      if (hp && hp.value) { showSuccess(); return; }

      const source = form.dataset.source === "modal" ? modalSource : form.dataset.source;
      const lead = {
        name,
        phone: "+91" + normalisePhone(form.elements.phone.value),
        email: form.elements.email.value.trim().toLowerCase(),
        whatsappOptIn: !!(form.elements.whatsapp && form.elements.whatsapp.checked),
        source,
        estimate: source === "estimator" ? estimateText : undefined,
        page: location.pathname,
        submittedAt: new Date().toISOString(),
      };

      const btn = $("button[type=submit]", form);
      const label = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = "Sending…";
      try {
        await submitLead(lead);
        showSuccess();
      } catch (err) {
        status.textContent = "Sorry, something went wrong. Please try again or call us.";
        status.classList.add("show");
      } finally {
        btn.disabled = false;
        btn.innerHTML = label;
      }
    });
  });

  /* ---------- Lightbox ---------- */
  const lb = $("#lightbox");
  if (lb) {
    const lbImg = $("img", lb), lbCap = $("figcaption", lb);
    let items = [], li = 0, lbLast = null;
    const show = () => {
      const fig = items[li];
      const img = $("img", fig);
      lbImg.src = img.dataset.full || img.currentSrc || img.src;
      lbImg.alt = img.alt;
      const title = $("strong", fig), sub = $("figcaption span span, figcaption small", fig);
      lbCap.innerHTML = "";
      if (title) {
        lbCap.textContent = title.textContent;
        if (sub) { const s = document.createElement("span"); s.textContent = sub.textContent; lbCap.appendChild(s); }
      }
    };
    const open = (fig) => {
      const gallery = fig.closest("[data-gallery]");
      items = $$(".shot", gallery).filter((f) => !f.classList.contains("hide"));
      li = Math.max(0, items.indexOf(fig));
      lbLast = document.activeElement;
      show();
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
      document.body.classList.add("no-scroll");
      $("[data-lb-close]", lb).focus();
    };
    const close = () => {
      lb.classList.remove("open");
      lb.setAttribute("aria-hidden", "true");
      document.body.classList.remove("no-scroll");
      lbLast && lbLast.focus && lbLast.focus();
    };
    const nav = (d) => { li = (li + d + items.length) % items.length; show(); };
    $$("[data-gallery] .shot").forEach((fig) => {
      fig.addEventListener("click", () => open(fig));
      fig.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(fig); } });
    });
    $("[data-lb-close]", lb).addEventListener("click", close);
    $("[data-lb-prev]", lb).addEventListener("click", () => nav(-1));
    $("[data-lb-next]", lb).addEventListener("click", () => nav(1));
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "ArrowRight") nav(1);
      if (e.key === "ArrowLeft") nav(-1);
    });
    window.__tsCloseLightbox = close;
  }

  /* ---------- Gallery filters (design ideas page) ---------- */
  const filters = $$(".filters button");
  if (filters.length) {
    const shots = $$(".gallery .shot");
    const apply = (cat) => {
      filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === cat)));
      shots.forEach((s) => s.classList.toggle("hide", cat !== "all" && !s.dataset.cat.split(" ").includes(cat)));
    };
    filters.forEach((b) => {
      const n = b.dataset.filter === "all" ? shots.length : shots.filter((s) => s.dataset.cat.split(" ").includes(b.dataset.filter)).length;
      const sup = document.createElement("sup"); sup.textContent = n; b.appendChild(sup);
      b.addEventListener("click", () => {
        apply(b.dataset.filter);
        history.replaceState(null, "", b.dataset.filter === "all" ? location.pathname : "#" + b.dataset.filter);
      });
    });
    const fromHash = location.hash.slice(1);
    apply(filters.some((b) => b.dataset.filter === fromHash) ? fromHash : "all");
  }

  /* ---------- Escape key ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (lb && lb.classList.contains("open")) return window.__tsCloseLightbox();
    if (modal && modal.classList.contains("open")) return closeModal();
    if (document.body.classList.contains("menu-open")) setMenu(false);
  });
})();
