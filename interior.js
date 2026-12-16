'use strict';
(() => {
  // Only painted walls receive vines. The evening picture and footer stay clear.
  const walls = [...document.querySelectorAll('.hero-shell,#place,.menu-section,#visit,#full-menu-page')];
  function pendant(className) {
    const node = document.createElement('span');
    node.className = 'pendant ' + className;
    node.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.src = 'assets/optimized/orange-pendant.webp';
    img.loading = 'lazy'; img.alt = ''; img.width = 480; img.height = 640; img.decoding = 'async';
    node.append(img);
    return node;
  }
  walls.forEach(section => {
    const wall = document.createElement('div');wall.className = 'vine-wall';wall.setAttribute('aria-hidden','true');section.prepend(wall);
  });
  if (document.querySelector(".hero")) {
  // Each pendant is parented to the actual edge it hangs from.
  document.querySelector('.hero').append(pendant('ceiling-pendant'));
  const ribbon = document.createElement('span');ribbon.className='ribbon-lights';ribbon.setAttribute('aria-hidden','true');
  ribbon.append(pendant('ribbon-pendant ribbon-pendant--one'),pendant('ribbon-pendant ribbon-pendant--two'));
  document.querySelector('.ticker').append(ribbon);
  const scene = document.createElement('div');scene.className='scene-lights';scene.setAttribute('aria-hidden','true');
  scene.append(pendant('scene-pendant scene-pendant--one'),pendant('scene-pendant scene-pendant--two'));
  document.querySelector('#evening').append(scene);
  }
  // Align the two different stems across adjoining green wall sections.
  let frame=0;
  function align(){frame=0;walls.forEach(section=>{if(section.getClientRects().length)section.style.setProperty('--vine-offset',-(section.getBoundingClientRect().top+scrollY)+'px');});}
  function schedule(){if(!frame)frame=requestAnimationFrame(align);}
  const resize=new ResizeObserver(schedule);walls.forEach(section=>resize.observe(section));
  window.addEventListener('resize',schedule,{passive:true});document.fonts.ready.then(schedule);schedule();
  // Approved chandelier behaviour is unchanged.
  const fixture=document.querySelector('.place-light');
  if(fixture&&'IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    fixture.classList.add('fixture-waiting');
    const observer=new IntersectionObserver(entries=>{if(!entries.some(entry=>entry.isIntersecting))return;fixture.classList.remove('fixture-waiting');fixture.classList.add('fixture-arrived');observer.disconnect();},{threshold:.1});observer.observe(fixture);
  }
  // Stop decorative animation work when its scene is outside the viewport.
  if ('IntersectionObserver' in window) {
    const motion = new IntersectionObserver(entries => entries.forEach(entry => {
      entry.target.style.setProperty('--motion-state', entry.isIntersecting ? 'running' : 'paused');
    }));
    document.querySelectorAll('.hero-art,.scene-lights,.route-illustration').forEach(node => motion.observe(node));
  }
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('page-idle', document.hidden);
  });
})();

// A single curved cord and small warm bulbs, following the host's edge.
function garland(host, kind, count) {
  const cord = document.createElement('span');
  cord.className = 'fairy ' + kind;
  cord.ariaHidden = 'true';
  for (let i = 0; i < count; i++) {
    const bulb = document.createElement('i');
    bulb.style.setProperty('--pos', ((i + .5) / count * 100) + '%');
    const t = (i + .5) / count * 2 - 1;
    bulb.style.setProperty('--drop', (100 * Math.sqrt(1 - t * t)) + '%');
    bulb.style.setProperty('--delay', (-i * 1.73) + 's');
    bulb.style.setProperty('--cycle', (3.2 + i * 7 % 13 / 5) + 's');
    cord.append(bulb);
  }
  host.append(cord);
}
const winter = [11, 0].includes(new Date().getMonth());
document.querySelectorAll('.sheet').forEach(host => garland(host, 'drape', 12));
if (winter) {
  document.querySelectorAll('.header,.catalog-heading').forEach(host => {
    garland(host, 'drape', 30);
  });
  document.querySelectorAll('.brand-badge').forEach(host => garland(host, 'rim', 16));
  document.querySelectorAll('.floating-nav').forEach(host => garland(host, 'rim', 32));
  garland(document.querySelector('.invitation'), 'drape', 18);

  document.querySelectorAll('.city-frame').forEach(host => garland(host, 'rim', 66));
  document.querySelectorAll('.evening').forEach(host => {
    garland(host, 'drape', 42);
    garland(host, 'drape lower', 42);
  });
}
{
  if ('IntersectionObserver' in window) {
    const lights = new IntersectionObserver(entries => entries.forEach(({target, isIntersecting}) => {
      target.style.setProperty('--motion-state', isIntersecting ? 'running' : 'paused');
    }));
    document.querySelectorAll('.fairy').forEach(cord => lights.observe(cord));
  }
}
