import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api.js';
import PostCard from '../components/PostCard.jsx';

export default function SDGPage() {
  const { slug } = useParams();
  const [sdg, setSdg] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Simple theme map for SDGs by slug (can be expanded or moved to config)
  const themeMap = {
    'no-poverty': '#e5243b',
    'zero-hunger': '#dda63a',
    'good-health-and-well-being': '#4c9f38',
    'quality-education': '#c5192d',
    'gender-equality': '#ff3a21',
    'clean-water-and-sanitation': '#26bde2',
    'affordable-and-clean-energy': '#fcc30b',
    'decent-work-and-economic-growth': '#a21942',
    'industry-innovation-and-infrastructure': '#fd6925',
    'reduced-inequalities': '#dd1367',
    'sustainable-cities-and-communities': '#fd9d24',
    'responsible-consumption-and-production': '#bf8b2e',
    'climate-action': '#3f7e44',
    'life-below-water': '#0a97d9',
    'life-on-land': '#56c02b',
    'peace-justice-and-strong-institutions': '#00689d',
    'partnerships-for-the-goals': '#19486a',
  };

  useEffect(() => {
    setLoading(true);
    (async () => {
      try {
        const res = await api.get(`/sdgs/${slug}`);
        setSdg(res.data?.data?.sdg || null);
        setPosts(res.data?.data?.posts || []);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) return <div>Loading...</div>;
  if (!sdg) return <div>SDG not found.</div>;

  const themeColor = themeMap[sdg.slug] || '#16a34a';

  return (
    <div className="space-y-6">
      <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-zinc-800">
        <div style={{ backgroundColor: themeColor }} className="h-20 w-full" />
        <div className="p-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{sdg.title}</h1>
            <p className="text-sm text-gray-600 dark:text-gray-300">/{sdg.slug}</p>
            {sdg.description && (
              <p className="mt-2 max-w-2xl text-gray-700 dark:text-gray-300">{sdg.description}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            {sdg.iconUrl ? (
              <img src={sdg.iconUrl} alt={sdg.title} className="w-12 h-12 object-contain" />
            ) : null}
            <Link to="/sdgs" className="self-start text-sm text-primary hover:underline">All SDGs</Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {posts.map(p => (
          <PostCard key={p._id} post={p} />
        ))}
      </div>
    </div>
  );
}
