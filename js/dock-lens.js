export function bindDockLens(dock, selectView) {
  if (!dock || !CSS.supports('selector(:has(*))')) return;

  const buttons = [...dock.querySelectorAll('.bottom-item')];
  let gesture;
  let suppressClick = false;

  function trackAt(clientX) {
    const { left, width } = buttons[0].getBoundingClientRect();
    const track = (clientX - left) / width - 0.5;
    return Math.max(0, Math.min(buttons.length - 1, track));
  }

  dock.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, sliding: false };
  });

  dock.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    if (!gesture.sliding) {
      const horizontal = Math.abs(event.clientX - gesture.x);
      const vertical = Math.abs(event.clientY - gesture.y);
      if (vertical >= 8 && vertical >= horizontal) {
        suppressClick = true;
        gesture = null;
        return;
      }
      if (horizontal < 8) return;
      dock.setPointerCapture(event.pointerId);
      gesture.sliding = true;
      suppressClick = true;
      dock.classList.add('is-sliding');
    }
    dock.style.setProperty('--dock-drag-track', trackAt(event.clientX));
  });

  function endGesture(event) {
    if (gesture?.id !== event.pointerId) return;
    const { sliding } = gesture;
    gesture = null;
    if (!sliding) return;

    const { top, bottom } = dock.getBoundingClientRect();
    if (event.type === 'pointerup' && event.clientY >= top - 24 && event.clientY <= bottom + 24) {
      const selected = buttons[Math.round(trackAt(event.clientX))];
      if (!selected.classList.contains('is-active')) selectView(selected.dataset.nav);
    }
    dock.classList.remove('is-sliding');
    dock.style.removeProperty('--dock-drag-track');
  }

  dock.addEventListener('pointerup', endGesture);
  dock.addEventListener('pointercancel', endGesture);
  dock.addEventListener('lostpointercapture', event => {
    if (event.target === dock) endGesture(event);
  });
  dock.addEventListener('pointerleave', event => {
    if (gesture?.id === event.pointerId && !gesture.sliding) gesture = null;
  });
  dock.addEventListener('click', event => {
    if (!suppressClick || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}
