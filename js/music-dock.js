export function bindMusicDock() {
  const disc = document.querySelector('#musicDisc');
  const panel = document.querySelector('#musicPanel');
  const frame = document.querySelector('#musicFrame');
  const minimize = document.querySelector('#musicMinimize');
  const viewport = window.visualViewport;
  let position, drag, suppressClick = false;

  function place(x, y) {
    const width = disc.offsetWidth, height = disc.offsetHeight;
    if (!width || !height) return;
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const right = left + (viewport?.width ?? innerWidth) - width - 8;
    const bottom = top + (viewport?.height ?? innerHeight) - height - 8;
    position = {
      x: Math.max(left + 8, Math.min(x, right)),
      y: Math.max(top + 8, Math.min(y, bottom)),
    };
    Object.assign(disc.style, { left: position.x + 'px', top: position.y + 'px', right: 'auto', bottom: 'auto' });
  }

  function setOpen(open) {
    if (open && !frame.getAttribute('src')) frame.src = 'https://www.chimera.audio/';
    // Keep one iframe attached across renders and while minimized so its audio session survives.
    panel.classList.toggle('is-minimized', !open);
    panel.inert = !open;
    panel.setAttribute('aria-hidden', String(!open));
    disc.setAttribute('aria-expanded', String(open));
    (open ? minimize : disc).focus({ preventScroll: true });
  }

  disc.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0) return;
    const rect = disc.getBoundingClientRect();
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: rect.left, y: rect.top, moved: false };
    suppressClick = false;
    disc.setPointerCapture(event.pointerId);
  });
  disc.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    place(drag.x + dx, drag.y + dy);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    disc.addEventListener(type, event => {
      if (event.pointerId !== drag?.id) return;
      suppressClick = drag.moved;
      drag = null;
    });
  }
  disc.addEventListener('click', event => {
    if (suppressClick && event.detail) { suppressClick = false; return; }
    setOpen(panel.classList.contains('is-minimized'));
  });
  minimize.addEventListener('click', () => setOpen(false));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') setOpen(false);
  });
  const clamp = () => { if (position) place(position.x, position.y); };
  window.addEventListener('resize', clamp);
  viewport?.addEventListener('resize', clamp);
  viewport?.addEventListener('scroll', clamp);
}
