// ══════════════════════════════════════════════
// 瘦子E.SO – interacciones (index y discografía)
// Cada bloque revisa si el elemento existe, así el
// mismo archivo sirve para las dos páginas.
// ══════════════════════════════════════════════
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mqMobile = matchMedia('(max-width: 800px)');

const nav = document.getElementById('nav');
const heroPhoto = document.querySelector('.hero-photo');
const heroKanji = document.querySelector('.hero-kanji');
const tl = document.getElementById('cronologia');
const track = document.getElementById('tlTrack');
const tlBar = document.getElementById('tlBar');
let lastY = scrollY;

// ── Cronología horizontal (solo index) ──
function sizeTimeline() {
  if (!tl) return;
  if (mqMobile.matches || reduceMotion) { tl.style.height = ''; return; }
  // alto de la sección = lo que hay que desplazar en horizontal + una pantalla
  tl.style.height = (track.scrollWidth - innerWidth + innerHeight) + 'px';
}

function onScroll() {
  const y = scrollY;

  // el nav se esconde al bajar y vuelve al subir
  if (nav) nav.classList.toggle('is-hidden', y > lastY && y > 300);
  lastY = y;

  // parallax del hero
  if (heroPhoto && !reduceMotion && y < innerHeight) {
    heroPhoto.style.transform = `scale(1.08) translateY(${y * 0.15}px)`;
    heroKanji.style.translate = `0 ${y * 0.35}px`;
  }

  if (tl) {
    if (!mqMobile.matches && !reduceMotion) {
      const total = tl.offsetHeight - innerHeight;
      const p = Math.min(Math.max((y - tl.offsetTop) / total, 0), 1);
      track.style.transform = `translateX(${-p * (track.scrollWidth - innerWidth)}px)`;
      tlBar.style.width = (p * 100) + '%';
    } else {
      track.style.transform = '';
    }
  }
}

addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { sizeTimeline(); onScroll(); });
addEventListener('load', () => { sizeTimeline(); onScroll(); });
sizeTimeline();
onScroll();

// ── Aparición al hacer scroll ──
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visible');
    io.unobserve(e.target);
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// ── Contadores de las stats ──
const countIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const end = +el.dataset.count;
    const suffix = el.dataset.suffix || '';
    countIO.unobserve(el);
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min((t - t0) / 1400, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + (k === 1 ? suffix : '');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}, { threshold: 0.6 });
document.querySelectorAll('[data-count]').forEach((el) => countIO.observe(el));

// ── Barra de vidrio líquido: la píldora se desliza y el texto se expande ──
const gnav = document.querySelector('.gnav');
if (gnav) {
  const blob = gnav.querySelector('.gnav-blob');
  const gItems = [...gnav.querySelectorAll('.gnav-item')];
  const active = gnav.querySelector('.is-active') || gItems[0];
  let current = active;

  // Calcula dónde va a quedar cada ícono cuando termine la animación,
  // así la píldora viaja directo a su lugar final.
  function finalBox(target) {
    const gap = parseFloat(getComputedStyle(gnav).columnGap) || 0;
    let left = 0, width = 0;
    for (const it of gItems) {
      const cs = getComputedStyle(it);
      const label = it.querySelector('.gnav-label');
      const base = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 20; // padding + ícono
      const extra = label.scrollWidth + parseFloat(getComputedStyle(document.documentElement).fontSize) * .55;
      const w = it === target ? base + extra : base;
      if (it === target) { width = w; break; }
      left += w + gap;
    }
    return { left, width };
  }

  function moveTo(item) {
    current = item;
    gItems.forEach((it) => it.classList.toggle('is-current', it === item));
    const { left, width } = finalBox(item);
    blob.style.transform = `translateX(${left}px)`;
    blob.style.width = width + 'px';
  }

  gItems.forEach((it) => {
    it.addEventListener('mouseenter', () => moveTo(it));
    it.addEventListener('focus', () => moveTo(it));
  });
  gnav.addEventListener('mouseleave', () => moveTo(active));
  gnav.addEventListener('focusout', (e) => { if (!gnav.contains(e.relatedTarget)) moveTo(active); });

  // primera posición sin animación
  blob.style.transition = 'none';
  moveTo(active);
  requestAnimationFrame(() => requestAnimationFrame(() => { blob.style.transition = ''; }));
  document.fonts && document.fonts.ready.then(() => moveTo(current));
  addEventListener('resize', () => moveTo(current));

  // ── Modo oscuro ──
  const toggle = gnav.querySelector('.theme-toggle');
  const root = document.documentElement;
  function paintToggle() {
    const dark = root.dataset.theme === 'dark';
    const text = dark ? 'Modo claro' : 'Modo oscuro';
    toggle.querySelector('.gnav-label').textContent = text;
    toggle.setAttribute('aria-label', 'Cambiar a ' + text.toLowerCase());
  }
  paintToggle();
  toggle.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', root.dataset.theme);
    paintToggle();
    moveTo(current); // el texto cambió de largo
  });
}

// ── Disco activo en la barra de discos según la sección visible ──
const anchorLinks = [...document.querySelectorAll('.disco-bar a[href^="#"]')];
const secIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    anchorLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    // en la barra de discos, que el activo quede a la vista en celular
    const current = document.querySelector(`.disco-bar a[href="#${e.target.id}"]`);
    if (current) {
      const list = current.closest('ul');
      list.scrollTo({ left: current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });
new Set(anchorLinks.map((a) => a.getAttribute('href'))).forEach((id) => {
  const s = document.querySelector(id);
  if (s) secIO.observe(s);
});

// ── Galería: al hacer clic en una foto, se abre grande (si no te gusta, borrá este bloque) ──
const lightbox = document.getElementById('lightbox');
if (lightbox) {
  const lbImg = lightbox.querySelector('img');
  const lbCap = lightbox.querySelector('.lightbox-cap');
  document.querySelectorAll('.gal-item').forEach((item) => {
    item.addEventListener('click', () => {
      const img = item.querySelector('img');
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = item.querySelector('.gal-cap').textContent;
      lightbox.showModal();
    });
  });
  lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
  // clic afuera de la foto también cierra
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
}
