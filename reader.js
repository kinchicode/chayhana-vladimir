'use strict';
(() => {
  const kitchen = document.querySelector('.kitchen-photo');
  if (kitchen) viewerLink(kitchen, [{title:'Открытая кухня',src:kitchen.href}],0);
  const dialog = document.querySelector('#reader');
  const get = selector => dialog.querySelector(selector);
  const desk = get('.desk'), binding = get('.binding'), large = get('.magnified');
  const category = get('select'), zoomButton = get('.enlarge');
  const back = get('[data-turn="-1"]'), next = get('[data-turn="1"]');
  let library, flip, page = 0, selected = 0, sheets, origin, gesture, generation = 0;
  function loadEngine() {
    if (!library) library = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'page-flip.js';
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    return library;
  }
  function leaf(n) {
    const node = document.createElement('div');
    node.className = 'leaf';
    if (!n) {
      node.classList.add('cloth');
      node.innerHTML = '<img src="assets/basilik/brand/basilik-round.png" alt=""><span>ЧАЙХАНА</span><strong>«БАЗИЛИК»</strong><b>МЕНЮ</b><em>Вкус, с которым хочется остаться</em>';
    } else {
      const item = pages[n-1];
      const image = new Image();
      image.alt = item.title;
      image.draggable = false;
      image.dataset.src = item.src;
      image.onerror = () => { image.onerror = null; image.src = item.preview; };
      const folio = document.createElement('span');
      folio.className = 'folio';
      folio.textContent = n;
      node.append(image,folio);
    }
    return node;
  }
  function paired() {
    return flip?.getOrientation() === 'landscape' && page > 0 && page < pages.length;
  }
  function refresh(n) {
    page = n;
    const end = paired() ? n+1 : n;
    for (let i=Math.max(1,n-2);i<=Math.min(pages.length,end+2);i++) {
      const image = sheets[i].querySelector('img');
      if (!image.hasAttribute('src')) image.src = image.dataset.src;
    }
    if (selected < n || selected > end) selected = n;
    category.value = selected;
    get('output').textContent = n ? (n === end ? n : n+'–'+end)+' / '+pages.length : 'Обложка';
    back.disabled = !n;
    next.disabled = end === pages.length;
    zoomButton.disabled = !n;
    if (!large.hidden) next.disabled = selected === pages.length;
    desk.classList.toggle('spread', !!paired());
    desk.classList.toggle('front', !n);
    desk.classList.toggle('last', n === pages.length);
    if (!flip) binding.replaceChildren(sheets[n]);
  }
  function zoomPage(n) {
    large.hidden = !n;
    binding.hidden = !!n;
    large.replaceChildren();
    if (n) {
      const img = new Image();
      img.src = pages[n-1].src;
      img.alt = pages[n-1].title;
      large.append(img);
      large.scrollTo(0,0);
    }
    zoomButton.textContent = n ? 'Уменьшить' : 'Увеличить';
    zoomButton.setAttribute('aria-label',zoomButton.textContent+' страницу');
  }
  function jump(n) {
    flip?.getRender().finishAnimation();
    zoomPage(0);
    selected = n;
    if (flip) {
      flip.turnToPage(n);
      refresh(flip.getCurrentPageIndex());
    } else refresh(n);
  }
  function turn(direction) {
    if (!large.hidden) {
      const n = selected + direction;
      if (n > 0 && n <= pages.length) { jump(n); zoomPage(n); }
      else if (!n) jump(0);
      return;
    }
    if (direction > 0 ? next.disabled : back.disabled) return;
    if (!flip) return jump(page+direction);
    flip.getRender().finishAnimation();
    if (flip.getState() !== 'read') return;
    const from = flip.getCurrentPageIndex();
    if (direction > 0) flip.flipNext('bottom');
    else flip.flipPrev('bottom');
    const active = flip;
    setTimeout(() => {
      if (flip === active && flip.getState() === 'flipping' && flip.getCurrentPageIndex() === from) flip.getRender().finishAnimation();
    }, 1100);
  }
  function measure() {
    const two = desk.clientWidth >= 710 && desk.clientHeight >= 390;
    const width = Math.floor(Math.min(desk.clientWidth/(two ? 2 : 1),desk.clientHeight*1838/2600,690));
    binding.style.setProperty('--leaf',width+'px');
    binding.classList.toggle('double',two);
    if (flip) {
      flip.getRender().finishAnimation();
      flip.getSettings().minWidth = two ? width : width+1;
      flip.update();
      refresh(flip.getCurrentPageIndex());
    }
  }
  function dispose() {
    flip?.destroy();
    flip = null;
    gesture = null;
    binding.classList.remove('engine');
    binding.replaceChildren();
  }
  async function openBook(trigger) {
    origin = trigger;
    const id = ++generation;
    setNav(false);
    dialog.showModal();
    syncDialogState();
    category.focus({preventScroll:true});
    sheets = Array.from({length:pages.length+1},(_,i)=>leaf(i));
    measure();
    jump(0);
    if (reducedMotion.matches || !CSS.supports('clip-path','polygon(0 0,100% 0,0 100%)')) return;
    try {
      await loadEngine();
      if (id !== generation || !dialog.open || page || gesture) return;
      const host = document.createElement('div');
      host.className = 'volume';
      binding.classList.add('engine');
      binding.replaceChildren(host);
      const width = binding.clientWidth / (binding.classList.contains('double') ? 2 : 1);
      flip = new St.PageFlip(host, {
        width:1838,height:2600,size:'stretch',minWidth:width+(binding.clientWidth===width ? 1 : 0),
        minHeight:1,maxWidth:1000,maxHeight:1415,showCover:true,autoSize:false,
        useMouseEvents:false,flippingTime:580,maxShadowOpacity:.48,drawShadow:true
      });
      flip.on('flip', event => refresh(event.data));
      flip.loadFromHTML(sheets);
      measure();
    } catch {
      dispose();
      sheets = Array.from({length:pages.length+1},(_,i)=>leaf(i));
      refresh(0);
    }
  }
  if ('ResizeObserver' in window) new ResizeObserver(() => {
    if (dialog.open) measure();
  }).observe(desk);
  else window.addEventListener('resize',()=>{ if (dialog.open) measure(); });
  dialog.addEventListener('close',()=>{
    generation++;
    dispose();
    zoomPage(0);
    const restore = origin?.getClientRects().length ? origin : document.querySelector('.menu-portal, .catalog-book button');
    restore?.focus({preventScroll:true});
  });
  document.querySelectorAll('[data-open-menu]').forEach(trigger => {
    trigger.addEventListener('click',event=>{
      if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      openBook(trigger);
    });
  });
  get('.home-book').onclick = () => jump(0);
  category.onchange = () => jump(Number(category.value));
  back.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  zoomButton.onclick = () => {
    flip?.getRender().finishAnimation();
    zoomPage(large.hidden ? selected : 0);
  };
  dialog.addEventListener('keydown',e=>{
    if (e.target===category && e.key.startsWith('Arrow') && e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      turn(e.key==='ArrowRight' ? 1 : -1);
    }
  });
  function point(e) {
    const rect = (binding.querySelector('.volume') || binding).getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  }
  binding.onpointerdown = e=>{
    if (!e.isPrimary || e.button !== 0 || (flip && flip.getState() !== 'read')) return;
    const pos = point(e);
    binding.setPointerCapture(e.pointerId);
    gesture = {pos,id:e.pointerId,drag:false};
  };
  binding.onpointermove = e=>{
    if (!gesture || gesture.id!==e.pointerId || !flip || e.pointerType!=='mouse') return;
    const pos = point(e);
    if (!gesture.drag && Math.abs(pos.x-gesture.pos.x)>6) {
      flip.startUserTouch(gesture.pos);
      flip.userMove(gesture.pos,true);
      gesture.drag=true;
    }
    if (gesture.drag) flip.userMove(pos,true);
  };
  binding.onpointercancel = e=>{
    if (gesture?.drag) flip.userStop(point(e));
    gesture = null;
  };
  binding.onpointerup = e=>{
    if (!gesture || gesture.id!==e.pointerId) return;
    const {pos,drag} = gesture;
    gesture = null;
    const end = point(e), dx=end.x-pos.x;
    if (drag) return flip.userStop(end);
    if (Math.abs(dx)>24) return turn(dx<0 ? 1 : -1);
    if (Math.abs(end.y-pos.y)>20) return;
    const x=pos.x/binding.clientWidth;
    if (flip && page===pages.length && !paired() && binding.classList.contains('double')) {
      if (x<.12) return turn(-1);
      return zoomPage(page);
    }
    if (!page) turn(1);
    else if (x<.19 || x>.81) turn(x<.19 ? -1 : 1);
    else {
      selected=page+(paired() && x>.5 ? 1 : 0);
      category.value=selected;
      zoomPage(selected);
    }
  };
})();
