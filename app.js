'use strict';

const booking = document.querySelector('#booking-dialog');
const gallery = document.querySelector('#gallery-dialog');
const mobileNav = document.querySelector('#mobile-nav');
const navToggle = document.querySelector('.nav-toggle');
let navCloseTimer;
function setNav(open) {
  if (!navToggle) return;
  clearTimeout(navCloseTimer);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Закрыть навигацию' : 'Открыть навигацию');
  mobileNav.inert = !open;
  if (open) {
    mobileNav.hidden = false;
    void mobileNav.offsetHeight;
    mobileNav.classList.add('is-open');
  } else {
    mobileNav.classList.remove('is-open');
    navCloseTimer = setTimeout(() => { mobileNav.hidden = true; }, 320);
  }
}
navToggle?.addEventListener('click', () => setNav(navToggle.getAttribute('aria-expanded') !== 'true'));
mobileNav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setNav(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navToggle?.getAttribute('aria-expanded') === 'true') {
    setNav(false);
    navToggle.focus();
  }
});
window.matchMedia('(min-width:621px)').addEventListener('change', event => {
  if (event.matches) setNav(false);
});
if (mobileNav) mobileNav.inert = true;

function syncDialogState() {
  document.body.classList.toggle('modal-open', Boolean(document.querySelector('dialog[open]')));
}
document.querySelectorAll('[data-booking]').forEach(button => button.addEventListener('click', () => {
  setNav(false);
  booking.showModal();
  syncDialogState();
}));
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', syncDialogState);
});

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.body.classList.add('has-motion');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
}

if (location.hash === '#menu/all') location.replace(new URL('menu/', document.baseURI));
booking.querySelectorAll('a').forEach(a => a.addEventListener('click', () => booking.close()));

// The only optional third-party resource is the interactive city map.
const privacy = document.querySelector('#privacy');
const gate = document.querySelector('.map-gate');
const preference = 'basilik-map-v1';
const lifetime = 180 * 86400000;
function readChoice() {
  try {
    const saved = JSON.parse(localStorage.getItem(preference));
    if (saved?.until > Date.now() && ['yes','no'].includes(saved.value)) return saved.value;
    localStorage.removeItem(preference);
  } catch { /* Private browsing may disable storage. */ }
  return null;
}
let mapChoice;
function applyChoice(value) {
  mapChoice = value;
  document.querySelector('#choice-state').textContent = value === 'yes'
    ? 'Необязательные cookie разрешены.' : 'Необязательные cookie отключены.';
  if (!gate) return;
  const frame = gate.parentElement.querySelector('iframe');
  gate.hidden = value === 'yes';
  const pan = document.querySelector('#pan-map');
  pan.hidden = !gate.hidden;
  if (!gate.hidden) {
    gate.parentElement.parentElement.classList.remove('explore');
    pan.textContent = 'Включить управление картой';
    frame?.remove();
  } else if (!frame && !gate.closest('#live-map').hidden) {
    const map = document.createElement('iframe');
    map.title = 'Чайхана Базилик — Владимир, Вокзальная улица, 6';
    map.loading = 'lazy';
    map.referrerPolicy = 'no-referrer';
    map.src = 'https://yandex.ru/map-widget/v1/?ll=40.415483%2C56.128290&pt=40.415483%2C56.128290,pm2rdm&z=15&lang=ru_RU';
    map.tabIndex = -1;
    gate.after(map);
  }
}
applyChoice(readChoice());
window.addEventListener('storage', e => {
  if (e.key === preference || !e.key) applyChoice(readChoice());
});
window.addEventListener('pageshow', event => {
  if (event.persisted) applyChoice(readChoice());
});
document.querySelectorAll('[data-settings]').forEach(button => button.onclick = () => {
  privacy.showModal();
  syncDialogState();
});
document.querySelectorAll('[data-consent]').forEach(button => button.onclick = () => {
  const value = button.dataset.consent;
  try {
    localStorage.setItem(preference, JSON.stringify({value, until: Date.now() + lifetime}));
  } catch { /* The choice still applies on this page. */ }
  privacy.close();
  applyChoice(value);
});

// Both galleries follow the finger using the browser's native scrolling and snapping.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stage = gallery.querySelector('.viewport');
const zoom = gallery.querySelector('.viewer-zoom');
const pages = JSON.parse(document.querySelector('#menu-pages').textContent);
const photos = JSON.parse(document.querySelector('#photos')?.textContent || '[]');
const album = document.querySelector('.album-track');
let slides = [], current = 0;

function position(track) {
  return Math.max(0, Math.min(track.children.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
}
function goTo(track, index, instant = false) {
  const count = track.children.length;
  const target = (index + count) % count;
  track.scrollTo({left: track.clientWidth * target, behavior: instant || reducedMotion.matches ? 'instant' : 'smooth'});
}
function zoomTo(on) {
  const frame = stage.children[current];
  if (!frame) return;
  if (on) frame.querySelector('img').src = slides[current].src;
  frame.classList.toggle('zoomed', on);
  stage.classList.toggle('zoom-active', on);
  zoom.textContent = on ? '−' : '+';
  zoom.setAttribute('aria-pressed', String(on));
  zoom.setAttribute('aria-label', on ? 'Уменьшить' : 'Увеличить');
  frame.scrollTo(0, 0);
}
function displaySlide(index) {
  current = index;
  const item = slides[current];
  document.querySelector('#gallery-description').textContent = item.title;
  document.querySelector('#gallery-count').textContent = slides.length > 1 ? (current + 1) + ' / ' + slides.length : '';
  // Only the visible frame needs the large file. Preload adjacent previews.
  for (const n of [current, current - 1, current + 1]) {
    const slide = slides[n];
    if (!slide) continue;
    const image = stage.children[n].firstChild;
    if (n === current && stage.clientWidth > 720) {
      image.src = slide.src;
    } else if (!image.hasAttribute('src')) image.src = slide.preview || slide.src;
  }
}
function openViewer(list, index) {
  slides = list;
  stage.replaceChildren(...slides.map(slide => {
    const frame = document.createElement('div');
    const img = new Image();
    img.alt = slide.title;
    img.decoding = 'async';
    img.onerror = () => {
      img.onerror = null;
      if (slide.preview) img.src = slide.preview;
    };
    frame.append(img);
    return frame;
  }));
  gallery.querySelectorAll('[data-step]').forEach(b => b.hidden = slides.length < 2);
  gallery.showModal();
  syncDialogState();
  goTo(stage, index, true);
  displaySlide(index);
  zoomTo(false);
}
stage.addEventListener('scroll', () => {
  if (!gallery.open) return;
  const index = position(stage);
  if (current !== index) {
    zoomTo(false);
    displaySlide(index);
  }
});
function step(delta) {
  zoomTo(false);
  goTo(stage, current + delta);
}
zoom.onclick = () => zoomTo(!stage.classList.contains('zoom-active'));
gallery.querySelectorAll('[data-step]').forEach(b => b.onclick = () => step(Number(b.dataset.step)));
gallery.onkeydown = e => {
  if (stage.classList.contains('zoom-active')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  }
};
gallery.addEventListener('close', () => {
  if (album && slides === photos) goTo(album, current, true);
  stage.classList.remove('zoom-active');
  stage.replaceChildren();
});
const courtyard = document.querySelector('.courtyard-photo');
if (courtyard) courtyard.onclick = () => openViewer([{
  title:'Роспись зала чайханы «Базилик»', src:'assets/venue/mural.webp', preview:'assets/venue/mural-small.webp'
}], 0);

function viewerLink(link, list, index) {
  link.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    openViewer(list, index);
  };
}
document.querySelectorAll('[data-sheet]').forEach(link => viewerLink(link, pages, Number(link.dataset.sheet)));
if (album) {
  const count = document.querySelector('.album-bar output');
  album.querySelectorAll('a').forEach((link, index) => viewerLink(link, photos, index));
  function updateAlbum() {
    const number = position(album) + 1;
    Array.from(album.children).forEach((photo,i) => { photo.tabIndex = i === number-1 ? 0 : -1; });
    count.textContent = number + ' / ' + photos.length;
    album.closest('.album').style.setProperty('--progress', (number * 100 / photos.length) + '%');
  }
  updateAlbum();
  const region = album.closest('.album');
  const toggle = region.querySelector('.auto-photo');
  let automatic = !reducedMotion.matches;
  let visible = false, timer;
  function schedule() {
    clearInterval(timer);
    toggle.textContent = automatic ? 'Ⅱ' : '▷';
    toggle.setAttribute('aria-label', automatic ? 'Приостановить показ' : 'Включить показ');
    if (!automatic || !visible || document.hidden) return;
    timer = setInterval(() => {
      if (!document.querySelector('dialog[open]')) goTo(album, position(album) + 1);
    }, 6500);
  }
  function stop(event) {
    if (event.target === toggle) return;
    automatic = false;
    schedule();
  }
  toggle.onclick = () => { automatic = !automatic; schedule(); };
  for (const action of ['pointerdown','focusin','wheel']) region.addEventListener(action, stop, {passive:true});
  region.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    automatic = false;
    schedule();
    goTo(album,position(album) + (e.key === 'ArrowRight' ? 1 : -1));
  });
  document.addEventListener('visibilitychange',schedule);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, {threshold:.45}).observe(album);
  else visible = true;
  schedule();
  album.addEventListener('scroll', () => {
    if (parseInt(count.textContent, 10) !== position(album) + 1) updateAlbum();
  });
  document.querySelectorAll('[data-move]').forEach(b => b.onclick = () => goTo(album, position(album) + Number(b.dataset.move)));
}

// Keep the dock stable through overscroll, small reversals and keyboard resizing.
(() => {
  const dock = document.querySelector('.floating-nav');
  if (!dock) return;
  let anchor = scrollY, last = scrollY, direction = 0;
  addEventListener('scroll', () => {
    const end = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const y = Math.max(0, Math.min(end, scrollY));
    const sign = Math.sign(y - last);
    if (!sign) return;
    if (sign !== direction) anchor = last;
    direction = sign;
    last = y;
    if (document.body.classList.contains('modal-open')) return;
    if (y < 12 || y >= end - 8 || y - anchor < -14) dock.classList.remove('away');
    else if (y - anchor > 34) dock.classList.add('away');
  }, {passive:true});
  const keyboard = () => dock.classList.toggle('typing',
    document.activeElement.matches('input,textarea,select,[contenteditable=true]') ||
    (window.visualViewport?.height || innerHeight) < innerHeight * .74);
  document.addEventListener('focusin', keyboard);
  document.addEventListener('focusout', () => requestAnimationFrame(keyboard));
  window.visualViewport?.addEventListener('resize', keyboard);
})();

if (gate) {
  const paper = document.querySelector('#drawing');
  const live = document.querySelector('#live-map');
  const pan = document.querySelector('#pan-map');
  function allowPan(enabled) {
    live.classList.toggle('explore', enabled);
    pan.textContent = enabled ? 'Вернуть прокрутку страницы' : 'Включить управление картой';
    const frame = live.querySelector('iframe');
    if (frame) frame.tabIndex = enabled ? 0 : -1;
  }
  pan.onclick = () => allowPan(!live.classList.contains('explore'));
  const switches = document.querySelectorAll('.view-switch button');
  switches.forEach((button, i) => button.onclick = () => {
    switches.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    live.hidden = i === 0;
    paper.hidden = !live.hidden;
    applyChoice(mapChoice);
    allowPan(false);
  });

  const atlas = paper.querySelector('svg');
  const walk = paper.querySelector('#walk');
  const dot = paper.querySelector('.traveller');
  const length = walk.getTotalLength();
  atlas.style.setProperty('--distance', length);
  let frameId;
  function play() {
    cancelAnimationFrame(frameId);
    atlas.classList.remove('playing');
    if (reducedMotion.matches) return;
    void atlas.getBoundingClientRect();
    atlas.classList.add('playing');
    const start = performance.now() + 900;
    function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 2300));
      const p = walk.getPointAtLength(length * t);
      dot.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
      if (paper.hidden) atlas.classList.remove('playing');
      else if (t < 1 && !reducedMotion.matches) frameId = requestAnimationFrame(tick);
    }
    tick(performance.now());
  }
  document.querySelector('#again').onclick = play;
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        observer.disconnect();
        play();
      }
    }, {threshold:.28});
    observer.observe(atlas);
  }
}
