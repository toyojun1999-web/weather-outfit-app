import { useState } from 'react';

// 折りたたみカード。初めて開いた時に onFirstOpen を呼ぶ（遅延取得用）。
export default function CollapsibleCard({ title, subtitle, children, onFirstOpen }) {
  const [open, setOpen] = useState(false);
  const [openedOnce, setOpenedOnce] = useState(false);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !openedOnce) {
      setOpenedOnce(true);
      onFirstOpen?.();
    }
  };
  return (
    <section className="card collapsible">
      <button type="button" className="collapsible-head" onClick={toggle} aria-expanded={open}>
        <span>
          <h2>{title}</h2>
          {subtitle && <span className="muted">{subtitle}</span>}
        </span>
        <span className={`chev ${open ? 'open' : ''}`} aria-hidden="true">▼</span>
      </button>
      {open && <div className="collapsible-body">{children}</div>}
    </section>
  );
}
