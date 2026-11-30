const page = document.documentElement;
const header = document.querySelector(".site-header");
const themeColor = document.querySelector('meta[name="theme-color"]');
const nameHeading = document.querySelector("#hero-title");
const heroSettings = document.querySelector(".hero-settings");
const settingsTrigger = heroSettings.querySelector(".settings-trigger");
const settingsControls = heroSettings.querySelector(".settings-controls");
const themeToggle = settingsControls.querySelector(".theme-toggle");
const musicToggle = heroSettings.querySelector(".music-toggle");
const musicPlayer = document.querySelector("#hero-music");
const musicStatus = document.querySelector("#music-status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const footer = document.querySelector(".footer");
const backToTop = document.querySelector(".back-to-top");
const sections = Array.from(document.querySelectorAll("main section[id]")).reverse();
const navigation = new Map(
  Array.from(header.querySelectorAll("a[href^='#']"), (link) => [link.hash.slice(1), link])
);

let activeLink;
let framePending = false;
let headerHeight;

function updateThemeControl() {
  themeToggle.setAttribute("aria-pressed", String(page.dataset.theme === "light"));
  themeColor.content = getComputedStyle(page).getPropertyValue("--background").trim();
}

function toggleTheme() {
  const theme = page.dataset.theme === "light" ? "dark" : "light";
  page.dataset.theme = theme;
  updateThemeControl();

  try {
    localStorage.setItem("portfolio-theme", theme);
  } catch {
    // The current page can still switch themes when storage is blocked.
  }
}
updateThemeControl();
themeToggle.addEventListener("click", toggleTheme);

function toggleDisclosure(button, panel) {
  panel.hidden = !panel.hidden;
  button.setAttribute("aria-expanded", String(!panel.hidden));
}

settingsTrigger.addEventListener("click", () => toggleDisclosure(settingsTrigger, settingsControls));
heroSettings.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !settingsControls.hidden) {
    toggleDisclosure(settingsTrigger, settingsControls);
    settingsTrigger.focus();
  }
});
function updateMusicControl() {
  const playing = !musicPlayer.paused;
  musicToggle.setAttribute("aria-pressed", String(playing));
  musicToggle.title = playing ? "Pause Waiting Around" : "Play Waiting Around";
}

musicPlayer.addEventListener("play", updateMusicControl);
musicPlayer.addEventListener("pause", updateMusicControl);
musicToggle.addEventListener("click", async () => {
  if (!musicPlayer.paused) {
    musicPlayer.pause();
    return;
  }

  musicStatus.hidden = true;
  try {
    await musicPlayer.play();
  } catch (error) {
    if (error.name !== "AbortError") {
      musicStatus.textContent = "Music could not play. Try again.";
      musicStatus.hidden = false;
    }
    updateMusicControl();
  }
});
heroSettings.hidden = false;

function bounceLetter(event) {
  if (reducedMotion.matches) return;
  event.target.closest(".name-letter")?.classList.add("is-bouncing");
}

nameHeading.addEventListener("pointerover", (event) => {
  if (event.pointerType !== "touch") bounceLetter(event);
});
nameHeading.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") bounceLetter(event);
});

function clearLetterBounce(event) {
  if (event.animationName === "letter-bounce") {
    event.target.parentElement.classList.remove("is-bouncing");
  }
}
nameHeading.addEventListener("animationend", clearLetterBounce);
nameHeading.addEventListener("animationcancel", clearLetterBounce);

function updateScrollState() {
  framePending = false;

  const viewportHeight = page.clientHeight;
  const scrollableHeight = page.scrollHeight - viewportHeight;
  const distanceFromBottom = scrollableHeight - window.scrollY;
  const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
  const currentSection = sections.find(
    (section) => section.getBoundingClientRect().top <= headerHeight + 20
  );
  // The last section can be shorter than the remaining viewport.
  const atBottom = scrollableHeight > 0 && distanceFromBottom <= 2;
  const nextLink = navigation.get((atBottom ? sections[0] : currentSection)?.id);
  const showBackToTop = window.scrollY > viewportHeight * .75
    && footer.getBoundingClientRect().top > viewportHeight;

  header.style.setProperty("--scroll-progress", Math.max(0, Math.min(1, progress)));
  backToTop.hidden = !showBackToTop && document.activeElement !== backToTop;

  if (nextLink !== activeLink) {
    activeLink?.removeAttribute("aria-current");
    nextLink?.setAttribute("aria-current", "location");
    activeLink = nextLink;
  }
}

function scheduleScrollUpdate() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(updateScrollState);
}

function updatePageGeometry() {
  headerHeight = header.offsetHeight;
  page.style.setProperty("--header-height", `${headerHeight}px`);
  scheduleScrollUpdate();
}

updatePageGeometry();
window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
window.addEventListener("resize", updatePageGeometry);
backToTop.addEventListener("blur", scheduleScrollUpdate);

if ("ResizeObserver" in window) {
  const layoutObserver = new ResizeObserver(updatePageGeometry);
  layoutObserver.observe(header);
  layoutObserver.observe(document.querySelector("main"));
}

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      revealObserver.unobserve(entry.target);

      // Keep content near the top of the viewport visible when opening a deep link.
      if (reducedMotion.matches || entry.boundingClientRect.top < page.clientHeight * .35) continue;

      entry.target.classList.add("is-revealing");
    }
  }, { rootMargin: "0px 0px -32px" });

  function clearReveal(event) {
    if (event.animationName === "rise-in") event.target.classList.remove("is-revealing");
  }
  document.body.addEventListener("animationend", clearReveal);
  document.body.addEventListener("animationcancel", clearReveal);

  const revealItems = document.querySelectorAll(".about-copy, .about .portrait, .impact, .section > h2, .card, .timeline-entry");
  for (const item of revealItems) revealObserver.observe(item);
}
