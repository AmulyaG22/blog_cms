import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api.js';

export default function SDGList() {
  const [sdgs, setSdgs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/sdgs');
        setSdgs(res.data?.data?.sdgs || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div>Loading SDGs...</div>;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">The Canvas</h1>
        <p className="text-gray-600 dark:text-gray-300">Explore posts by Sustainable Development Goal</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sdgs.map(sdg => (
          <Link key={sdg.slug} to={`/sdg/${sdg.slug}`} className="group block rounded-xl border bg-white dark:bg-zinc-900 p-4 hover:shadow-md transition">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">{sdg.id}</div>
              <div>
                <div className="font-semibold group-hover:text-primary">{sdg.title}</div>
                <div className="text-xs text-gray-500">{sdg.slug}</div>
              </div>
            </div>
            {sdg.description && <p className="mt-3 text-sm text-gray-600 line-clamp-3">{sdg.description}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
