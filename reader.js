'use strict';
(() => {
  // Based on kinchicode/chayhana-vladimir, visit-vladimir @ 26f206c.
  const dialog = document.querySelector('#reader');
  if (!dialog || !pages.length || !dialog.showModal) return;
  const get = selector => dialog.querySelector(selector);
  const desk = get('.desk'), binding = get('.binding'), large = get('.magnified');
  const category = get('select'), zoomButton = get('.enlarge');
  const label = get('.book-label');
  const back = get('[data-turn="-1"]'), next = get('[data-turn="1"]');
  let library, flip, page = 0, selected = 0, sheets, origin, gesture, generation = 0;
  function loadEngine() {
    if (!library) library = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'page-flip.js?v=4';
      script.onload = resolve;
      script.onerror = () => { library = null; script.remove(); reject(); };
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
      image.decoding = 'async';
      image.onload = () => node.classList.remove('waiting');
      image.onerror = () => {
        image.onerror = null;
        image.src = item.src;
      };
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
  // The light pages are ready for a turn before we decode the print originals.
  let detailTimer;
  function prepare(i, priority) {
    const sheet = sheets[i], image = sheet.querySelector('img');
    image.fetchPriority = priority;
    if (image.hasAttribute('src')) return;
    sheet.classList.add('waiting');
    image.src = pages[i-1].preview;
    image.decode?.().catch(() => {});
  }
  async function sharpen(i) {
    const sheet = sheets[i], image = sheet.querySelector('img');
    const src = pages[i-1].src;
    if (image.getAttribute('src') === src) return;
    const full = new Image();
    full.decoding = 'async';
    full.src = src;
    try {
      await full.decode?.();
    } catch { return; }
    if (dialog.open && sheet === sheets[i] && (page === i || (paired() && i === page+1))) {
      image.src = src;
    }
  }
  function markSelection(index) {
    selected = index;
    category.value = index;
    label.textContent = category.selectedOptions[0].textContent;
  }
  function refresh(n) {
    page = n;
    const end = paired() ? n+1 : n;
    clearTimeout(detailTimer);
    const stride = flip?.getOrientation() === 'landscape' ? 2 : 1;
    for (let i=Math.max(n,1); i<=end; i++) prepare(i,'high');
    const ahead = Math.min(pages.length,end + (n ? stride : 2));
    for (let i=end+1; i<=ahead; i++) prepare(i,n ? 'low' : 'high');
    for (let i=Math.max(1,n-stride); i<n; i++) prepare(i,'low');
    // Keep rapid skimming cheap. Zoom always requests the original immediately.
    if (n && !navigator.connection?.saveData && binding.clientWidth * devicePixelRatio / stride > 720) {
      detailTimer = setTimeout(() => {
        if (!dialog.open || !large.hidden || page !== n || gesture?.drag) return;
        for (let i=n; i<=end; i++) sharpen(i);
      }, 200);
    }
    markSelection(selected < n || selected > end ? n : selected);
    get('output').textContent = n ? (n === end ? n : n+'–'+end)+' / '+pages.length : 'Обложка';
    back.disabled = !n;
    next.disabled = end === pages.length;
    zoomButton.disabled = !n;
    if (!large.hidden) {
      next.disabled = selected === pages.length;
      get('output').textContent = selected+' / '+pages.length;
    }
    desk.classList.toggle('spread', !!paired());
    desk.classList.toggle('front', !n);
    desk.classList.toggle('last', n === pages.length && n % 2 === 1);
    if (!flip) binding.replaceChildren(sheets[n]);
  }
  function zoomPage(n) {
    large.hidden = !n;
    binding.hidden = !!n;
    large.replaceChildren();
    large.classList.remove('native');
    if (n) {
      markSelection(n);
      next.disabled = n === pages.length;
      get('output').textContent = n + ' / ' + pages.length;
      const img = new Image();
      const item = pages[n-1];
      img.fetchPriority = 'high';
      img.width = item.width;
      img.height = item.height;
      img.alt = item.title;
      img.src = sheets[n].querySelector('img').getAttribute('src') || item.preview;
      const full = new Image();
      full.fetchPriority = 'high';
      full.onload = () => {
        if (!large.contains(img)) return;
        img.src = item.src;
        sheets[n].querySelector('img').src = item.src;
      };
      full.src = item.src;
      img.title = 'Нажмите для просмотра в исходном размере';
      img.onclick = e => {
        const rect = img.getBoundingClientRect();
        const x = (e.clientX-rect.left)/rect.width, y = (e.clientY-rect.top)/rect.height;
        const native = large.classList.toggle('native');
        img.title = native ? 'По ширине экрана' : 'Нажмите для просмотра в исходном размере';
        large.scrollTo(x*img.clientWidth-large.clientWidth/2, y*img.clientHeight-large.clientHeight/2);
      };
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
    clearTimeout(detailTimer);
    const from = flip.getCurrentPageIndex();
    if (direction > 0) flip.flipNext('bottom');
    else flip.flipPrev('bottom');
    const active = flip;
    setTimeout(() => {
      if (flip === active && flip.getState() === 'flipping' && flip.getCurrentPageIndex() === from) flip.getRender().finishAnimation();
    }, 1100);
  }
  function measure() {
    if (!desk.clientWidth || !desk.clientHeight) return;
    const two = desk.clientWidth >= 710 && desk.clientHeight >= 390;
    const width = Math.floor(Math.min(desk.clientWidth/(two ? 2 : 1),desk.clientHeight*1838/2600,960));
    binding.style.setProperty('--leaf',width+'px');
    // Avoid fractional compositing offsets on the resting spread.
    binding.style.top = Math.floor((desk.clientHeight-width*2600/1838)/2)+'px';
    binding.classList.toggle('double',two);
    if (flip) {
      flip.getRender().finishAnimation();
      const keep = selected;
      flip.getSettings().minWidth = two ? width : width+1;
      flip.update();
      selected = keep;
      flip.turnToPage(keep);
      refresh(flip.getCurrentPageIndex());
    }
  }
  function dispose() {
    clearTimeout(detailTimer);
    flip?.destroy();
    flip = null;
    gesture = null;
    binding.classList.remove('engine');
    binding.replaceChildren();
  }
  async function openBook(trigger, startPage) {
    origin = trigger;
    const id = ++generation;
    setNav(false);
    dialog.showModal();
    syncDialogState();
    dialog.focus({preventScroll:true});
    sheets = Array.from({length:pages.length+1},(_,i)=>leaf(i));
    measure();
    jump(startPage);
    if (reducedMotion.matches || !CSS.supports('clip-path','polygon(0 0,100% 0,0 100%)')) return;
    try {
      await loadEngine();
      if (id !== generation || !dialog.open || !large.hidden) return;
      startPage = page;
      const host = document.createElement('div');
      host.className = 'volume';
      binding.classList.add('engine');
      binding.replaceChildren(host);
      const width = binding.clientWidth / (binding.classList.contains('double') ? 2 : 1);
      flip = new St.PageFlip(host, {
        width:1838,height:2600,size:'stretch',minWidth:width+(binding.clientWidth===width ? 1 : 0),
        minHeight:1,maxWidth:1000,maxHeight:1415,showCover:true,startPage,autoSize:false,
        useMouseEvents:false,flippingTime:410,maxShadowOpacity:.48,drawShadow:true
      });
      flip.loadFromHTML(sheets);
      flip.on('flip', event => refresh(event.data));
      measure();
    } catch {
      if (id !== generation || !dialog.open) return;
      const fallbackPage = selected;
      dispose();
      sheets = Array.from({length:pages.length+1},(_,i)=>leaf(i));
      refresh(fallbackPage);
    }
  }
  if ('ResizeObserver' in window) new ResizeObserver(() => {
    if (dialog.open) measure();
  }).observe(desk);
  else window.addEventListener('resize',()=>{ if (dialog.open) measure(); });
  dialog.addEventListener('close',()=>{
    generation++;
    dispose();
    sheets = [];
    zoomPage(0);
    const restore = origin?.getClientRects().length ? origin : document.querySelector('.menu-portal, .catalog-book button');
    restore?.focus({preventScroll:true});
  });
  document.querySelectorAll('[data-open-menu], .highlights [data-sheet]').forEach(trigger => {
    // Sheet indexes refer to the full catalog. The book has a cover at index 0.
    const startPage = trigger.hasAttribute('data-sheet') ? Number(trigger.dataset.sheet) + 1 : 0;
    trigger.hidden = false;
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls','reader');
    trigger.addEventListener('click',event=>{
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openBook(trigger, startPage);
    });
  });
  if (document.querySelector('#full-menu-page')) {
    get('.list-link').onclick = event => {
      event.preventDefault();
      dialog.close();
    };
  }
  get('.home-book').onclick = () => jump(0);
  category.onchange = () => jump(Number(category.value));
  back.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  zoomButton.onclick = () => {
    flip?.getRender().finishAnimation();
    if (large.hidden) zoomPage(selected);
    else { zoomPage(0); refresh(page); }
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
    // Closed covers occupy only the centered half of a wide spread.
    if (flip && binding.classList.contains('double') && !paired()) {
      if (!page && pos.x < binding.clientWidth/2) return;
      if (page && pos.x > binding.clientWidth/2) return;
    }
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
    if (drag) {
      flip.userStop(end);
      refresh(flip.getCurrentPageIndex());
      return;
    }
    const dy = Math.abs(end.y-pos.y);
    if (Math.abs(dx)>Math.max(24,dy)) return turn(dx<0 ? 1 : -1);
    if (dy>20) return;
    const x=pos.x/binding.clientWidth;
    if (flip && page===pages.length && page%2 && !paired() && binding.classList.contains('double')) {
      if (x<.12) return turn(-1);
      return zoomPage(page);
    }
    if (!page) turn(1);
    else if (x<.19 || (x>.81 && !next.disabled)) turn(x<.19 ? -1 : 1);
    else {
      zoomPage(page + (paired() && x>.5 ? 1 : 0));
    }
  };
})();
