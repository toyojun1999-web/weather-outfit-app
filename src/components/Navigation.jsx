import { TABS } from '../constants.js';

export default function Navigation({ page, setPage }) {
  return (
    <nav aria-label="メインナビゲーション" className="nav-tabs" role="tablist">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={page === t.id}
          className="nav-tab"
          onClick={() => setPage(t.id)}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
