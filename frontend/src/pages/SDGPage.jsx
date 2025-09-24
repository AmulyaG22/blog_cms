import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api.js';
import PostCard from '../components/PostCard.jsx';

export default function SDGPage() {
  const { slug } = useParams();
  const [sdg, setSdg] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{sdg.title}</h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">/{sdg.slug}</p>
          {sdg.description && (<p className="mt-2 max-w-2xl text-gray-700 dark:text-gray-300">{sdg.description}</p>)}
        </div>
        <Link to="/sdgs" className="self-start text-sm text-primary hover:underline">All SDGs</Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {posts.map(p => (
          <PostCard key={p._id} post={p} />
        ))}
      </div>
    </div>
  );
}
