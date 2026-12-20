import { useEffect, useRef, type ReactNode, type PointerEvent } from 'react';
import { Icon } from './Icon';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function pulse() {
  if (!reduced() && matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(10);
}

export function Sheet({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const drag = useRef({ id: -1, start: 0, last: 0, time: 0, speed: 0 });

  useEffect(() => {
    const node = modal.current!;
    node.showModal();
    return () => node.close();
  }, []);

  function finish(event: PointerEvent) {
    const d = drag.current;
    if (event.pointerId !== d.id) return;
    d.id = -1;
    const node = modal.current!;
    const velocity = event.timeStamp - d.time < 90 ? d.speed : 0;
    const distance = event.clientY - d.start;
    const dismiss = event.type === 'pointerup' && distance > 10 &&
      distance + velocity * 180 > node.offsetHeight * .4;
    node.style.transition = '';
    node.style.transform = '';
    if (!dismiss) return;
    pulse();
    if (reduced()) return onClose();
    const exit = node.animate([{ transform: 'translateY(' + distance + 'px)' },
      { transform: 'translateY(100%)' }], { duration: 180, easing: 'ease-out', fill: 'forwards' });
    exit.onfinish = onClose;
  }

  return <dialog ref={modal} aria-labelledby="sheet-title" onCancel={onClose}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="sheet-body">
      <div className="sheet-head"
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return;
          const node = modal.current!;
          const offset = node.getBoundingClientRect().bottom - window.innerHeight;
          node.getAnimations().forEach(a => a.cancel());
          node.style.transition = 'none';
          node.style.transform = 'translateY(' + offset + 'px)';
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, start: e.clientY - offset, last: e.clientY, time: e.timeStamp, speed: 0 };
        }}
        onPointerMove={e => {
          const d = drag.current;
          if (d.id !== e.pointerId) return;
          d.speed = (e.clientY - d.last) / Math.max(1, e.timeStamp - d.time);
          d.last = e.clientY;
          d.time = e.timeStamp;
          modal.current!.style.transform = 'translateY(' + Math.max(0, e.clientY - d.start) + 'px)';
        }} onPointerUp={finish} onPointerCancel={finish}>
        <h2 id="sheet-title">{title}</h2>
        <button aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      </div>
      {children}
    </div>
  </dialog>;
}
