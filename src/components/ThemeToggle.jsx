export default function ThemeToggle({ theme, toggleTheme }) {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={toggleTheme}
      aria-label={isDark ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
      aria-pressed={!isDark}
      title={isDark ? 'ライトモード' : 'ダークモード'}
    >
      {isDark ? '☀️' : '🌙'}
    </button>
  );
}
