import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../state/AuthContext.jsx';
import { useEffect, useState } from 'react';

export default function Navbar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [q, setQ] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark'); else root.classList.remove('dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
      <div className="container py-3 flex items-center justify-between gap-3">
        <Link to="/" className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">THE CANVAS</Link>
        <div className="hidden md:flex items-center gap-4 text-sm text-zinc-700 dark:text-zinc-300">
          <Link to="/" className="hover:text-primary">Latest</Link>
          <Link to="/sdgs" className="hover:text-primary">SDGs</Link>
          {token && <Link to="/create" className="hover:text-primary">Create</Link>}
        </div>
        <div className="flex items-center gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/?search=${encodeURIComponent(q)}`); }}
            placeholder="Search..."
            className="hidden sm:block w-48 md:w-64 px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm"
          />
          <button
            aria-label="Toggle theme"
            className="px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>
          {!token ? (
            <>
              <Link to="/login" className="px-3 py-1.5 rounded-md border hover:bg-zinc-100 dark:hover:bg-zinc-800">Login</Link>
              <Link to="/register" className="px-3 py-1.5 rounded-md bg-primary text-white hover:bg-green-600">Register</Link>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <span className="hidden sm:block text-sm">Hi, {user?.firstName || user?.username}</span>
              <button onClick={handleLogout} className="px-3 py-1.5 rounded-md border hover:bg-zinc-100 dark:hover:bg-zinc-800">Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
