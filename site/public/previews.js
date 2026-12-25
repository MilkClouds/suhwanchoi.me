(() => {
  const control = document.querySelector('#motion');
  const modal = document.querySelector('dialog');
  const touch = matchMedia('(hover: none) and (pointer: coarse)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let autoplay = !reducedMotion.matches;
  let hovered = null;
  const visible = new Set();
  const links = document.querySelectorAll('.preview[href$=".mp4"]');

  function sync() {
    control.hidden = !touch.matches;
    control.textContent = autoplay ? 'Pause videos' : 'Play videos';
    for (const link of links) {
      const paper = link.closest('article');
      const img = link.querySelector('img');
      const active = hovered === paper || paper.querySelector(':focus-visible')
        || (autoplay && touch.matches && !hovered && visible.has(link));
      const animate = active && !document.hidden && !modal.open && !paper.hidden;
      const src = animate ? img.dataset.motion : img.dataset.still;
      if (img.src !== src) img.src = src;
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const {target, intersectionRatio} of entries) {
      if (intersectionRatio >= 0.25) visible.add(target);
      else visible.delete(target);
    }
    sync();
  }, {threshold: 0.25});

  for (const link of links) {
    const img = link.querySelector('img');
    img.dataset.still = img.src;
    img.dataset.motion = link.href.replace(/\.mp4$/, '-motion.webp');
    observer.observe(link);
    const paper = link.closest('article');
    paper.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovered = paper;
      sync();
    });
    paper.addEventListener('pointerleave', () => {
      if (hovered === paper) hovered = null;
      sync();
    });
    paper.addEventListener('focusin', sync);
    paper.addEventListener('focusout', () => requestAnimationFrame(sync));
  }
  const zoom = document.createElement('img');
  zoom.className = 'hover-zoom';
  zoom.alt = '';
  zoom.hidden = true;
  document.body.append(zoom);
  let target;
  let timer;

  function closeZoom() {
    clearTimeout(timer);
    target = null;
    zoom.hidden = true;
    zoom.removeAttribute('src');
  }

  function placeZoom() {
    if (!target || !zoom.naturalWidth || modal.open) return;
    const rect = target.getBoundingClientRect();
    const gap = 14;
    const left = rect.right + gap;
    const ratio = zoom.naturalWidth / zoom.naturalHeight;
    const width = Math.min(760, document.documentElement.clientWidth - left - gap,
      innerHeight * 0.75 * ratio);
    if (width <= rect.width) return;
    const centered = rect.top + (rect.height - width / ratio) / 2;
    zoom.style.width = width + 'px';
    zoom.style.left = left + 'px';
    zoom.style.top = Math.max(gap, Math.min(centered, innerHeight - width / ratio - gap)) + 'px';
    zoom.hidden = false;
  }

  zoom.onload = placeZoom;
  for (const img of document.querySelectorAll('.preview img')) {
    img.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch' || modal.open || innerWidth <= 640) return;
      closeZoom();
      target = img;
      timer = setTimeout(() => {
        // Reuse the running loop for videos and the uncropped source for figures.
        zoom.src = img.dataset.motion || img.closest('a').href;
      }, 150);
    });
    img.addEventListener('pointerleave', closeZoom);
    img.addEventListener('pointerdown', closeZoom);
  }
  window.addEventListener('blur', closeZoom);
  window.addEventListener('scroll', closeZoom, {passive: true});
  window.addEventListener('resize', closeZoom);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeZoom();
  });
  control.onclick = () => {
    autoplay = !autoplay;
    sync();
  };
  touch.onchange = sync;
  reducedMotion.onchange = () => {
    autoplay = !reducedMotion.matches;
    sync();
  };
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(() => {
    closeZoom();
    sync();
  }).observe(modal, {attributes: true, attributeFilter: ['open']});
  document.querySelector('.filter').addEventListener('click', () => {
    hovered = null;
    closeZoom();
    sync();
  });
  sync();
})();
