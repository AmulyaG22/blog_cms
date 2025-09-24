export default function SDGTag({ label, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2 py-1 rounded-full text-xs border transition-colors ${
        active ? 'bg-primary text-white border-primary' : 'bg-transparent text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'
      }`}
      aria-pressed={active}
    >
      {label}
    </button>
  );
}
