import { useEffect, useState } from 'react';
import api from '../utils/api.js';
import PostCard from '../components/PostCard.jsx';

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/posts?limit=12'),
      api.get('/posts/featured')
    ]).then(([listRes, featuredRes]) => {
      setPosts(listRes.data.data.posts);
      setFeatured(featuredRes.data.data.posts);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {featured.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Featured</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featured.map(p => <PostCard key={p._id} post={p} />)}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Latest Posts</h1>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {posts.map(p => <PostCard key={p._id} post={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}
