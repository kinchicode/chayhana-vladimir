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
  navToggle.setAttribute('aria-label', open ? 'Р—Р°РєСЂС‹С‚СЊ РЅР°РІРёРіР°С†РёСЋ' : 'РћС‚РєСЂС‹С‚СЊ РЅР°РІРёРіР°С†РёСЋ');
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
const notice = document.querySelector('#cookie-notice');
const privacy = document.querySelector('#privacy');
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
const liveMap = document.querySelector('#live-map');
const mapGate = liveMap?.querySelector('.map-gate');
let hasMapConsent = false;
function syncMap() {
  if (!liveMap) return;
  const frame = liveMap.querySelector('iframe');
  mapGate.hidden = hasMapConsent;
  if (!hasMapConsent) {
    frame?.remove();
  } else if (!liveMap.hidden && !frame) {
    const template = document.querySelector('#basilik-map-content');
    liveMap.append(template.content.cloneNode(true));
  }
}
function applyChoice(value) {
  hasMapConsent = value === 'yes';
  syncMap();
  notice.hidden = Boolean(value);
  document.querySelector('#choice-state').textContent = value === 'yes'
    ? 'РќРµРѕР±СЏР·Р°С‚РµР»СЊРЅС‹Рµ cookie СЂР°Р·СЂРµС€РµРЅС‹.' : 'РќРµРѕР±СЏР·Р°С‚РµР»СЊРЅС‹Рµ cookie РѕС‚РєР»СЋС‡РµРЅС‹.';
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
  zoom.textContent = on ? 'в€’' : '+';
  zoom.setAttribute('aria-pressed', String(on));
  zoom.setAttribute('aria-label', on ? 'РЈРјРµРЅСЊС€РёС‚СЊ' : 'РЈРІРµР»РёС‡РёС‚СЊ');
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
  title:'Р РѕСЃРїРёСЃСЊ Р·Р°Р»Р° С‡Р°Р№С…Р°РЅС‹ В«Р‘Р°Р·РёР»РёРєВ»', src:'assets/venue/mural.webp', preview:'assets/venue/mural-small.webp'
}], 0);

function viewerLink(link, list, index) {
  link.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    openViewer(list, index);
  };
}
document.querySelectorAll('#full-menu-page [data-sheet]').forEach(link => viewerLink(link, pages, Number(link.dataset.sheet)));
const kitchen = document.querySelector('.kitchen-photo');
if (kitchen) {
  const image = kitchen.querySelector('img');
  viewerLink(kitchen, [{title: image.alt, src: kitchen.href, preview: image.src}], 0);
}
if (album) {
  const count = document.querySelector('.album-bar output');
  album.querySelectorAll('a').forEach((link, index) => viewerLink(link, photos, index));
  function updateAlbum() {
    const number = position(album) + 1;
    count.textContent = number + ' / ' + photos.length;
    album.parentElement.style.setProperty('--progress', (number * 100 / photos.length) + '%');
  }
  updateAlbum();
  album.addEventListener('scroll', () => {
    if (parseInt(count.textContent, 10) !== position(album) + 1) updateAlbum();
  });
  document.querySelectorAll('[data-move]').forEach(b => b.onclick = () => goTo(album, position(album) + Number(b.dataset.move)));
}

// The route and its moving point use the same coordinates as the painted scene.
if (document.querySelector('#live-map')) {
  const toggle = document.querySelector('.map-switch');
  const plan = document.querySelector('#plan');
  const line = plan.querySelector('#footpath');
  const traceLine = plan.querySelector('.trace');
  const point = plan.querySelector('.walker');
  const length = line.getTotalLength();
  let animation;
  function paint(progress) {
    const pos = line.getPointAtLength(length * progress);
    traceLine.style.strokeDasharray = (length * progress) + ' ' + (length + 1);
    point.setAttribute('cx', pos.x);
    point.setAttribute('cy', pos.y);
  }
  function trace() {
    cancelAnimationFrame(animation);
    if (reducedMotion.matches || plan.hidden) return paint(1);
    const start = performance.now();
    function draw(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 3200));
      paint(t * t * (3 - 2 * t));
      if (t < 1) animation = requestAnimationFrame(draw);
    }
    draw(start);
  }
  if ('IntersectionObserver' in window) {
    if (!reducedMotion.matches) paint(0);
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.intersectionRatio >= .4)) return;
      observer.disconnect();
      trace();
    }, {threshold:.4});
    observer.observe(plan);
  }
  reducedMotion.addEventListener('change', trace);
  toggle.hidden = false;
  const buttons = toggle.querySelectorAll('button');
  buttons.forEach(button => button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    buttons.forEach(item => {
      item.setAttribute('aria-pressed', String(item === button));
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== button;
    });
    syncMap();
    trace();
  });
}
