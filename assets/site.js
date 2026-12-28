// Small progressive enhancements: header state, scroll reveal, in-view video playback,
// screenshot slideshows and the animated phone-call transcript.
(() => {
  const SLIDE_INTERVAL_MS = 2600; // Time each screenshot stays visible in a slideshow.
  const BUBBLE_INTERVAL_MS = 1500; // Delay between call transcript bubbles.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // iOS status bar (time, signal, Wi-Fi, battery) and home indicator around each phone screenshot.
  const STATUS_ICONS =
    '<svg viewBox="0 0 74 13" fill="currentColor" aria-hidden="true">' +
    '<rect x="0" y="8.5" width="3" height="4" rx=".8"/><rect x="4.6" y="6.2" width="3" height="6.3" rx=".8"/>' +
    '<rect x="9.2" y="3.8" width="3" height="8.7" rx=".8"/><rect x="13.8" y="1.2" width="3" height="11.3" rx=".8"/>' +
    '<path d="M31.5 3.2a10.3 10.3 0 0 1 7.3 3l1.3-1.3a12.2 12.2 0 0 0-17.2 0l1.3 1.3a10.3 10.3 0 0 1 7.3-3Zm0 3.5a6.6 6.6 0 0 1 4.8 2l1.3-1.3a8.5 8.5 0 0 0-12.2 0l1.3 1.3a6.6 6.6 0 0 1 4.8-2Zm0 3.4a3 3 0 0 0-2.2.9l2.2 2.2 2.2-2.2a3 3 0 0 0-2.2-.9Z"/>' +
    '<rect x="46.5" y=".8" width="23" height="11.4" rx="3.4" fill="none" stroke="currentColor" stroke-opacity=".4"/>' +
    '<rect x="48.4" y="2.7" width="19.2" height="7.6" rx="2"/><path d="M71.2 4.6v3.8a2 2 0 0 0 0-3.8Z" fill-opacity=".45"/></svg>';
  document.querySelectorAll(".phone, .call-visual").forEach((device) => {
    if (device.querySelector(".device-status")) return;
    const status = document.createElement("div");
    status.className = "device-status";
    status.setAttribute("aria-hidden", "true");
    status.innerHTML = `<span>9:41</span>${STATUS_ICONS}`;
    const home = document.createElement("div");
    home.className = "device-home";
    home.setAttribute("aria-hidden", "true");
    device.prepend(status);
    device.append(home);
  });


  // Remember which home panel opened a detail page, and return to that panel on Back.
  // A panel id is stored instead of a pixel offset so lazy images and snapping cannot shift it.
  const RETURN_KEY = "showcase:returnPanel"; // Id of the home panel the visitor left from.
  const RESTORE_KEY = "showcase:restore"; // Set by a Back click so the home page restores the panel.
  const isDetailLink = (a) => /(commerzbank|haier|skydive)\.html$/.test(new URL(a.href, location.href).pathname);
  const homeStory = document.querySelector("[data-hscroll]");
  if (homeStory) {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    document.addEventListener("click", (event) => {
      const link = event.target.closest && event.target.closest("a[href]");
      const panel = link && isDetailLink(link) && link.closest(".panel[id]");
      if (panel) sessionStorage.setItem(RETURN_KEY, panel.id);
    });
  }
  document.querySelectorAll("a[data-back]").forEach((link) => {
    link.addEventListener("click", () => sessionStorage.setItem(RESTORE_KEY, "1"));
  });
  const restoreHomePosition = ({ final }) => {
    const nav = performance.getEntriesByType("navigation")[0];
    const wanted = sessionStorage.getItem(RESTORE_KEY) === "1" || (nav && nav.type === "back_forward");
    const id = sessionStorage.getItem(RETURN_KEY);
    if (final) sessionStorage.removeItem(RESTORE_KEY);
    if (!wanted || !id || window.location.hash) return;
    homeStory.dispatchEvent(new CustomEvent("hscroll:jump", { detail: id }));
  };

  const header = document.querySelector(".site-header");
  const syncHeaderHeight = () => {
    if (header) document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
  };
  const onScroll = () => header?.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", syncHeaderHeight);
  onScroll();
  syncHeaderHeight();

  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      }
    },
    { threshold: 0.12 },
  );
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  const videoObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting && !reduceMotion) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    },
    { threshold: 0.35 },
  );
  document.querySelectorAll("video[data-autoplay]").forEach((video) => videoObserver.observe(video));

  // Sound toggle on every recording. Browsers only autoplay muted video, so sound is opt-in;
  // turning it on restarts that recording and mutes any other one.
  const SOUND_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  const SOUND_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
  const soundButtons = [];
  const setSound = (button, video, on) => {
    video.muted = !on;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", on ? "关闭声音" : "开启声音");
    button.innerHTML = `${on ? SOUND_ON : SOUND_OFF}<span>${on ? "声音已开" : "开启声音"}</span>`;
  };
  document.querySelectorAll("video[data-autoplay]").forEach((video) => {
    const holder = video.closest(".screen") || video.parentElement;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sound-toggle";
    holder.append(button);
    soundButtons.push([button, video]);
    setSound(button, video, false);
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const turnOn = video.muted;
      soundButtons.forEach(([b, v]) => setSound(b, v, false));
      if (!turnOn) return;
      setSound(button, video, true);
      video.currentTime = 0;
      video.play().catch(() => {});
    });
    video.addEventListener("volumechange", () => {
      if (button.classList.contains("is-on") === !video.muted) return;
      if (!video.muted) soundButtons.forEach(([b, v]) => v !== video && setSound(b, v, false));
      setSound(button, video, !video.muted);
    });
  });

  function startSlideshow(container) {
    const slides = [...container.querySelectorAll("img")];
    const caption = container.parentElement.querySelector(".caption");
    if (slides.length === 0) return;
    let index = 0;
    const show = (next) => {
      slides[index].classList.remove("on");
      index = next;
      slides[index].classList.add("on");
      if (caption) caption.textContent = slides[index].dataset.caption || slides[index].alt;
    };
    show(0);
    if (slides.length < 2 || reduceMotion) return;
    let timer = null;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && timer === null) {
        timer = setInterval(() => show((index + 1) % slides.length), SLIDE_INTERVAL_MS);
      } else if (!entry.isIntersecting && timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    });
    observer.observe(container);
  }
  document.querySelectorAll(".slides").forEach(startSlideshow);

  function startCall(visual) {
    const bubbles = [...visual.querySelectorAll(".bubble")];
    const timerEl = visual.querySelector(".timer");
    let seconds = 0;
    let shown = 0;
    setInterval(() => {
      seconds += 1;
      if (timerEl) {
        const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
        const ss = String(seconds % 60).padStart(2, "0");
        timerEl.textContent = `${mm}:${ss}`;
      }
    }, 1000);
    if (reduceMotion) {
      bubbles.forEach((b) => b.classList.add("show"));
      return;
    }
    setInterval(() => {
      if (shown === bubbles.length) {
        bubbles.forEach((b) => b.classList.remove("show"));
        shown = 0;
        return;
      }
      bubbles[shown].classList.add("show");
      shown += 1;
    }, BUBBLE_INTERVAL_MS);
  }
  document.querySelectorAll(".call-visual").forEach(startCall);

  // Horizontal story: on wide screens the home page track is pinned and vertical scrolling
  // moves it sideways, one full-screen panel per project (narrow screens keep vertical flow).
  function initHorizontalStory(story) {
    const HORIZONTAL_QUERY = "(min-width: 861px)"; // Must match the CSS breakpoint for .hscroll.
    const EASE = 0.12; // Fraction of the remaining distance moved per frame (inertia).
    const track = story.querySelector(".hscroll-track");
    const progress = story.querySelector(".hscroll-progress");
    const media = window.matchMedia(HORIZONTAL_QUERY);
    let distance = 0;
    let current = 0;
    let frame = 0;

    const isActive = () => media.matches;
    const targetX = () => Math.min(distance, Math.max(0, window.scrollY - story.offsetTop));
    const render = () => {
      track.style.transform = `translate3d(${-current}px, 0, 0)`;
      story.dispatchEvent(new Event("hscroll:render"));
      if (progress) {
        progress.style.setProperty("--p", distance ? (current / distance).toFixed(4) : 0);
        progress.classList.toggle("is-done", window.scrollY > story.offsetTop + distance + 40);
      }
    };
    const tick = () => {
      const target = targetX();
      current = reduceMotion ? target : current + (target - current) * EASE;
      if (Math.abs(target - current) < 0.5) current = target;
      render();
      frame = current === target ? 0 : requestAnimationFrame(tick);
    };
    const schedule = () => {
      if (isActive() && !frame) frame = requestAnimationFrame(tick);
    };
    const layout = () => {
      if (!isActive()) {
        story.style.height = "";
        track.style.transform = "";
        return;
      }
      distance = Math.max(0, track.scrollWidth - window.innerWidth);
      story.style.height = `${distance + window.innerHeight}px`;
      current = targetX();
      render();
    };

    // Vertical page offset that shows the panel containing the element.
    const offsetFor = (element) => {
      const panel = element.closest(".panel") || element;
      return story.offsetTop + Math.min(distance, panel.offsetLeft);
    };
    const scrollToId = (id, behavior) => {
      const element = id && document.getElementById(id);
      if (!element || !story.contains(element) || !isActive()) return false;
      window.scrollTo({ top: offsetFor(element), behavior });
      return true;
    };

    // Instant jump used when returning from a detail page: no easing, no snap correction.
    story.addEventListener("hscroll:jump", (event) => {
      const element = document.getElementById(event.detail);
      if (!element) return;
      if (isActive()) {
        layout();
        window.scrollTo({ top: offsetFor(element), behavior: "instant" });
        current = targetX();
        render();
        syncNav();
      } else {
        (element.closest(".panel") || element).scrollIntoView({ block: "start", behavior: "instant" });
      }
    });

    document.addEventListener("click", (event) => {
      const link = event.target.closest && event.target.closest("a[href*='#']");
      if (!link || link.target || event.metaKey || event.ctrlKey) return;
      const url = new URL(link.href, window.location.href);
      if (url.pathname !== window.location.pathname) return;
      if (scrollToId(url.hash.slice(1), reduceMotion ? "auto" : "smooth")) {
        event.preventDefault();
        history.replaceState(null, "", url.hash);
      }
    });

    // Trackpad sideways swipes scroll the page so they move the track too.
    story.addEventListener(
      "wheel",
      (event) => {
        if (!isActive() || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
        event.preventDefault();
        window.scrollBy(0, event.deltaX);
      },
      { passive: false },
    );

    // Keep the header in sync with the panel under the screen centre.
    const panels = [...story.querySelectorAll(".panel")];
    const navLinks = [...document.querySelectorAll(".nav-links a[data-nav]")];
    let activeNav = "";
    const syncNav = () => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const hit = panels.find((panel) => {
        const r = panel.getBoundingClientRect();
        return r.left <= cx && r.right > cx && r.top <= cy && r.bottom > cy;
      });
      const nav = hit ? hit.dataset.nav : "";
      if (!nav || nav === activeNav) return;
      activeNav = nav;
      navLinks.forEach((a) => {
        const on = a.dataset.nav === nav;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
    };

    // Magnetic snap: once scrolling settles, glide to a panel edge instead of stopping halfway.
    const SNAP_IDLE_MS = 160; // Quiet time after the last scroll event before snapping.
    const SNAP_LEAD = 0.15; // Moving this far into the next panel commits to it.
    let lastY = window.scrollY;
    let direction = 0;
    let idleTimer = 0;
    const snapPoints = () => {
      const points = panels.map((panel) => Math.min(distance, panel.offsetLeft));
      points.push(distance);
      return [...new Set(points)].sort((a, b) => a - b);
    };
    const snap = () => {
      if (!isActive()) return;
      const x = window.scrollY - story.offsetTop;
      if (x <= 0 || x >= distance) return;
      const points = snapPoints();
      const i = points.findIndex((point, k) => point <= x && x < (points[k + 1] ?? Infinity));
      const from = points[i];
      const to = points[i + 1] ?? from;
      if (to === from || x === from) return;
      const progressInto = (x - from) / (to - from);
      let goForward = progressInto > 0.5;
      if (direction > 0) goForward = progressInto > SNAP_LEAD;
      if (direction < 0) goForward = progressInto > 1 - SNAP_LEAD;
      const top = story.offsetTop + (goForward ? to : from);
      window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== lastY) direction = Math.sign(y - lastY);
      lastY = y;
      schedule();
      requestAnimationFrame(syncNav);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(snap, SNAP_IDLE_MS);
    };

    // Arrow keys move one panel at a time.
    document.addEventListener("keydown", (event) => {
      if (!isActive() || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!["ArrowRight", "ArrowLeft", "PageDown", "PageUp"].includes(event.key)) return;
      const x = window.scrollY - story.offsetTop;
      if (x < 0 || x > distance) return;
      const forward = event.key === "ArrowRight" || event.key === "PageDown";
      const points = snapPoints();
      const next = forward ? points.find((p) => p > x + 2) : [...points].reverse().find((p) => p < x - 2);
      if (next === undefined) return;
      event.preventDefault();
      window.scrollTo({ top: story.offsetTop + next, behavior: reduceMotion ? "auto" : "smooth" });
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", layout);
    media.addEventListener("change", layout);
    layout();
    syncNav();
    if (window.location.hash) scrollToId(window.location.hash.slice(1), "auto");
    window.addEventListener("load", () => {
      layout();
      if (window.location.hash) scrollToId(window.location.hash.slice(1), "auto");
    });
  }

  // Scroll-driven word reveal (reference "word-reveal"): characters start faint and light up
  // one by one as the quote moves into place, horizontally on wide screens, vertically otherwise.
  function initWordReveal(quote) {
    // Positions as fractions of the viewport: [start lighting, all lit]. Horizontally the panel's
    // left edge is tracked (fully lit just before it snaps); vertically the reference's 76%→34% band.
    const RANGE_HORIZONTAL = [0.95, 0.12];
    const RANGE_VERTICAL = [0.76, 0.34];
    const units = [];
    const splitInto = (target, text) => {
      for (const ch of text) {
        if (/\s/.test(ch)) {
          target.append(ch);
          continue;
        }
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = ch;
        target.append(span);
        units.push(span);
      }
    };
    quote.setAttribute("aria-label", quote.textContent.replace(/\s+/g, " ").trim());
    [...quote.childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const holder = document.createDocumentFragment();
        splitInto(holder, node.textContent);
        node.replaceWith(holder);
      } else if (node.classList && node.classList.contains("hl")) {
        const text = node.textContent;
        node.textContent = "";
        splitInto(node, text);
      }
    });
    quote.querySelectorAll(".word").forEach((w) => w.setAttribute("aria-hidden", "true"));
    const highlights = [...quote.querySelectorAll(".hl")];
    const panel = quote.closest(".panel") || quote;
    const horizontal = window.matchMedia("(min-width: 861px)");

    const update = () => {
      let progress = 1;
      if (!reduceMotion) {
        const wide = horizontal.matches;
        const [start, end] = wide ? RANGE_HORIZONTAL : RANGE_VERTICAL;
        const along = wide
          ? panel.getBoundingClientRect().left / window.innerWidth
          : quote.getBoundingClientRect().top / window.innerHeight;
        progress = Math.min(1, Math.max(0, (start - along) / (start - end)));
      }
      const lit = Math.floor(progress * (units.length + 0.85));
      units.forEach((unit, index) => unit.classList.toggle("is-lit", index < lit));
      highlights.forEach((hl) => hl.classList.toggle("is-lit", [...hl.querySelectorAll(".word")].every((w) => w.classList.contains("is-lit"))));
    };
    window.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
    window.addEventListener("resize", update);
    document.querySelectorAll("[data-hscroll]").forEach((s) => s.addEventListener("hscroll:render", update));
    update();
  }
  document.querySelectorAll(".word-reveal").forEach(initWordReveal);

  // Coverflow carousel for flow screenshots: the active step is centred and largest, neighbours
  // shrink and sit behind frosted glass. Arrows, dots, clicks, swipes and arrow keys switch steps;
  // it auto-advances while visible and pauses on hover.
  function initCarousel(strip) {
    const STEP_GAP = 0.78; // Horizontal distance between neighbours, as a fraction of item width.
    const SIDE_SCALE = 0.2; // Scale lost per step away from the centre.
    const AUTO_MS = 3800; // Auto-advance interval while the carousel is visible.
    const items = [...strip.querySelectorAll(":scope > figure")];
    if (items.length < 2) return;
    strip.classList.add("carousel");
    items.forEach((item) => item.classList.add("cf-item"));
    const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    const prev = Object.assign(document.createElement("button"), { type: "button", className: "cf-nav cf-prev", innerHTML: icon("M15 6l-6 6 6 6") });
    const next = Object.assign(document.createElement("button"), { type: "button", className: "cf-nav cf-next", innerHTML: icon("M9 6l6 6-6 6") });
    prev.setAttribute("aria-label", "上一步");
    next.setAttribute("aria-label", "下一步");
    const dots = document.createElement("div");
    dots.className = "cf-dots";
    items.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", `第 ${i + 1} 步`);
      dot.addEventListener("click", () => go(i));
      dots.append(dot);
    });
    strip.append(prev, next, dots);
    let active = 0;
    let timer = 0;
    let visible = false;
    let hovering = false;

    function layout() {
      const captionSpace = 108; // Room for the one-line caption plus the dots.
      fitToScreen(captionSpace);
      const itemWidth = parseFloat(getComputedStyle(strip).getPropertyValue("--cf-w")) || 250;
      strip.style.setProperty("--cf-h", `${Math.round(itemWidth * 922 / 390 + captionSpace)}px`);
      items.forEach((item, i) => {
        const offset = circularOffset(i);
        const distance = Math.abs(offset);
        const scale = Math.max(0.4, 1 - SIDE_SCALE * distance);
        const x = offset * itemWidth * STEP_GAP * (1 - 0.08 * Math.max(0, distance - 1)) - itemWidth / 2;
        const wrapped = item._cfOffset !== undefined && Math.abs(offset - item._cfOffset) > 1;
        item._cfOffset = offset;
        item.style.zIndex = String(10 - distance);
        item.classList.toggle("is-active", offset === 0);
        item.setAttribute("aria-hidden", String(offset !== 0));
        if (wrapped) {
          // Jump to the opposite edge without sliding across the stage, then fade in.
          item.style.transition = "none";
          item.style.opacity = "0";
          item.style.transform = `translateX(${x}px) scale(${scale})`;
          void item.offsetWidth;
          item.style.transition = "";
        } else {
          item.style.transform = `translateX(${x}px) scale(${scale})`;
        }
        item.style.opacity = distance > 2 ? "0" : "1";
      });
      [...dots.children].forEach((dot, i) => dot.classList.toggle("is-active", i === active));
    }
    // Position relative to the active item on a ring, e.g. 5 items with item 1 active: 4 5 [1] 2 3.
    function circularOffset(index) {
      const count = items.length;
      const forward = (((index - active) % count) + count) % count;
      return forward > Math.floor((count - 1) / 2) ? forward - count : forward;
    }
    // On wide screens size the phone so the whole flow (title, phone, caption) fits one screen.
    function fitToScreen(captionSpace) {
      const MIN_W = 160; // Smallest phone width, for short laptop screens.
      const MAX_W = 380; // Largest phone width, keeps neighbours visible.
      if (!window.matchMedia("(min-width: 861px)").matches) {
        strip.style.removeProperty("--cf-w");
        return;
      }
      const header = document.querySelector(".site-header");
      const headerH = header ? header.offsetHeight : 76;
      document.documentElement.style.setProperty("--header-h", `${headerH}px`);
      const head = strip.closest(".flow")?.querySelector(".flow-head");
      const headH = head ? head.offsetHeight + 8 : 0;
      const free = window.innerHeight - headerH - headH - 36 - 18 - captionSpace;
      const width = Math.max(MIN_W, Math.min(MAX_W, free * 390 / 922));
      strip.style.setProperty("--cf-w", `${Math.round(width)}px`);
    }
    function go(index) {
      active = (index + items.length) % items.length;
      layout();
      restart();
    }
    function restart() {
      clearInterval(timer);
      timer = 0;
      if (visible && !hovering && !reduceMotion) timer = setInterval(() => go(active + 1), AUTO_MS);
    }
    prev.addEventListener("click", () => go(active - 1));
    next.addEventListener("click", () => go(active + 1));
    items.forEach((item, i) => item.addEventListener("click", () => { if (i !== active) go(i); }));
    strip.addEventListener("mouseenter", () => { hovering = true; restart(); });
    strip.addEventListener("mouseleave", () => { hovering = false; restart(); });
    strip.tabIndex = 0;
    strip.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") { event.preventDefault(); go(active - 1); }
      if (event.key === "ArrowRight") { event.preventDefault(); go(active + 1); }
    });
    let startX = null;
    strip.addEventListener("pointerdown", (event) => { startX = event.clientX; });
    strip.addEventListener("pointerup", (event) => {
      if (startX === null) return;
      const dx = event.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
    });
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; restart(); }, { threshold: 0.4 }).observe(strip);
    window.addEventListener("resize", layout);
    layout();
  }
  document.querySelectorAll("[data-carousel]").forEach(initCarousel);
  document.querySelectorAll("[data-hscroll]").forEach(initHorizontalStory);
  if (document.querySelector("[data-hscroll]")) {
    restoreHomePosition({ final: false });
    window.addEventListener("load", () => restoreHomePosition({ final: true }), { once: true });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) sessionStorage.removeItem(RESTORE_KEY);
    });
  }

  // Hero stage 2-tab switcher (Skydive flagship video showcase).
  document.querySelectorAll("[data-hero-tabs]").forEach((stage) => {
    const tabs = [...stage.querySelectorAll("[data-hero-tab]")];
    const panels = [...stage.querySelectorAll("[data-hero-panel]")];
    const activate = (targetId) => {
      tabs.forEach((btn) => {
        const on = btn.dataset.heroTab === targetId;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", String(on));
      });
      panels.forEach((panel) => {
        const on = panel.dataset.heroPanel === targetId;
        panel.classList.toggle("is-active", on);
        const video = panel.querySelector("video");
        if (!video) return;
        if (!on) {
          video.pause();
          video.muted = true;
        } else if (!reduceMotion) {
          video.play().catch(() => {});
        }
      });
    };
    tabs.forEach((btn) => btn.addEventListener("click", () => activate(btn.dataset.heroTab)));
    stage.querySelectorAll("[data-replay-audio]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const panel = btn.closest("[data-hero-panel]");
        const video = panel?.querySelector("video");
        if (!video) return;
        soundButtons.forEach(([b, v]) => setSound(b, v, v === video));
        video.muted = false;
        video.currentTime = 0;
        video.play().catch(() => {});
      });
    });
  });

  // Architecture 4-candidate gallery filter.
  document.querySelectorAll("[data-arch-filter]").forEach((bar) => {
    const buttons = [...bar.querySelectorAll("[data-arch-choice]")];
    const container = bar.closest("section") || document;
    const cards = [...container.querySelectorAll("[data-arch-card]")];
    const apply = (choice) => {
      buttons.forEach((btn) => {
        const on = btn.dataset.archChoice === choice;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      cards.forEach((card) => {
        card.hidden = choice !== "all" && card.dataset.archCard !== choice;
      });
    };
    buttons.forEach((btn) => btn.addEventListener("click", () => apply(btn.dataset.archChoice)));
  });

  // Sticky quick-jump pill bar active state tracking.
  document.querySelectorAll("[data-jump-bar]").forEach((bar) => {
    const links = [...bar.querySelectorAll("a[href^='#']")];
    const targets = links
      .map((link) => ({ link, el: document.getElementById(link.getAttribute("href").slice(1)) }))
      .filter((item) => item.el);
    if (!targets.length) return;
    const setActive = (id) => {
      links.forEach((link) => {
        const on = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", on);
        if (on) link.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
      });
    };
    const spy = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 },
    );
    targets.forEach(({ el }) => spy.observe(el));
    setActive(targets[0].el.id);
  });
})();
