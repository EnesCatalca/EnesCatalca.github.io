// Motion for the linocut page. Without this file the page still shows everything (see the fallback in <head>).
window.__anim = true;
const root = document.documentElement;

// Headline: wrap each word so it can be stamped on its own. The text itself stays the same for screen readers.
const h1 = document.querySelector('.hero h1');
// If the 3 s fallback already showed the page, do not hide the headline again.
if (h1 && !root.classList.contains('ready')) {
  const words = h1.textContent.trim().split(/\s+/);
  h1.setAttribute('aria-label', h1.textContent.trim());
  h1.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--w:${i}">${w}</span>`).join(' ');
}

// Start the hero once fonts are in, so words are stamped in their final shape.
const start = () => root.classList.add('ready');
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
setTimeout(start, 1200);

// Reveal on scroll: stamps, the PR ticket, the raven.
const reveal = (el) => el.classList.add('in');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); }
  }, { threshold: 0.25 });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('[data-reveal]').forEach(reveal);
}

// The contact sheet prints once, when it scrolls into view.
const sheet = document.getElementById('kagit');
if (sheet) {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { sheet.classList.add('printed'); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(sheet);
  } else {
    sheet.classList.add('printed');
  }
}

// Ink roller: progress down the page drives the stripe and the roller.
const merdane = document.querySelector('.merdane');
let queued = false;
const roll = () => {
  queued = false;
  const max = root.scrollHeight - innerHeight;
  merdane.style.setProperty('--p', max > 0 ? Math.min(1, Math.max(0, scrollY / max)).toFixed(4) : '0');
};
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(roll); } }, { passive: true });
addEventListener('resize', roll);
roll();

// The belt only runs while it is on screen.
const belt = document.getElementById('hat');
if (belt && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => belt.classList.toggle('durdu', !e.isIntersecting)).observe(belt);
}
