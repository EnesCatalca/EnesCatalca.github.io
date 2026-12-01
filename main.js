// The contact sheet prints once, when it scrolls into view.
const sheet = document.getElementById('kagit');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      sheet.classList.add('printed');
      io.disconnect();
    }
  }, { threshold: 0.4 });
  io.observe(sheet);
} else {
  sheet.classList.add('printed');
}
