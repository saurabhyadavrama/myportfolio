/* Saurabh Yadav — Portfolio interactions
   Vanilla JavaScript. No frameworks, trackers or external requests. */
(() => {
  "use strict";

  const root = document.documentElement;
  const header = document.getElementById("site-header");
  const navToggle = document.getElementById("nav-toggle");
  const primaryNav = document.getElementById("primary-nav");
  const progressBar = document.getElementById("scroll-progress");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Keep the copyright year current. */
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = String(Math.max(2026, new Date().getFullYear()));

  /* ── Mobile navigation ─────────────────────────────────────── */
  const isMenuOpen = () => header.classList.contains("nav-open");

  function setMenu(open) {
    header.classList.toggle("nav-open", open);
    document.body.classList.toggle("menu-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
  }

  navToggle.addEventListener("click", () => setMenu(!isMenuOpen()));

  primaryNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      if (isMenuOpen()) setMenu(false);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMenuOpen()) {
      setMenu(false);
      navToggle.focus();
    }
  });

  /* Keep keyboard focus inside the open menu. */
  header.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !isMenuOpen()) return;
    const focusable = Array.from(header.querySelectorAll("a[href], button:not([disabled])"))
      .filter((el) => el.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const desktopQuery = window.matchMedia("(min-width: 901px)");
  const closeMenuOnDesktop = (event) => {
    if (event.matches && isMenuOpen()) setMenu(false);
  };
  if (typeof desktopQuery.addEventListener === "function") {
    desktopQuery.addEventListener("change", closeMenuOnDesktop);
  } else if (typeof desktopQuery.addListener === "function") {
    desktopQuery.addListener(closeMenuOnDesktop);
  }

  /* ── Scroll progress, header state & active section ────────── */
  const navLinks = Array.from(document.querySelectorAll(".nav__link"));
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  let scrollQueued = false;

  function updateOnScroll() {
    const scrollTop = window.scrollY || root.scrollTop;
    const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));

    header.classList.toggle("is-scrolled", scrollTop > 24);
    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;

    let currentId = "home";
    const threshold = window.innerHeight * 0.4;
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= threshold) currentId = section.id;
    });
    if (scrollTop >= maxScroll - 2) currentId = "contact";

    navLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${currentId}`;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    scrollQueued = false;
  }

  function requestScrollUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateOnScroll);
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateOnScroll();

  /* ── Reveal sections as they enter the viewport ────────────── */
  const revealItems = Array.from(document.querySelectorAll(".reveal"));

  if (!("IntersectionObserver" in window) || prefersReducedMotion.matches) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* ── Copy email address ────────────────────────────────────── */
  const copyButton = document.getElementById("copy-email");
  const copyLabel = copyButton ? copyButton.querySelector(".copy-btn__label") : null;
  const toast = document.getElementById("toast");
  let toastTimer;
  let copyTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3000);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* Fall through to the legacy copy path. */
      }
    }

    try {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.top = "-9999px";
      helper.style.left = "-9999px";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.focus();
      helper.select();
      helper.setSelectionRange(0, text.length);
      const succeeded = document.execCommand("copy");
      helper.remove();
      return succeeded;
    } catch (error) {
      return false;
    }
  }

  if (copyButton && copyLabel) {
    copyButton.addEventListener("click", async () => {
      const email = copyButton.dataset.email || "";
      const copied = await copyText(email);
      window.clearTimeout(copyTimer);

      if (copied) {
        copyButton.classList.add("is-copied");
        copyLabel.textContent = "Copied!";
        showToast("Email address copied to clipboard.");
        copyTimer = window.setTimeout(() => {
          copyButton.classList.remove("is-copied");
          copyLabel.textContent = "Copy email address";
        }, 2400);
      } else {
        showToast("Couldn’t copy automatically — please select the email address instead.");
      }
    });
  }
})();
