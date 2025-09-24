import { useEffect, useState } from 'react';
import api from '../utils/api.js';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';

export default function AdminSDGAnalytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    (async () => {
      try {
        const res = await api.get(`/analytics/sdg-overview?days=${days}`);
        const perSdg = res.data?.data?.perSdg || [];
        setData(perSdg);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    })();
  }, [days]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">SDG Analytics Overview</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Aggregated views, likes, bookmarks over the past {days} days</p>
        </div>
        <select className="border rounded px-2 py-1" value={days} onChange={(e) => setDays(parseInt(e.target.value))}>
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
        </select>
      </div>

      {loading && <div>Loading analytics...</div>}
      {error && <div className="text-red-600 text-sm">{error}</div>}

      {!loading && !error && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <h2 className="font-semibold mb-3">Views by SDG</h2>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="sdg" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="views" name="Views" fill="#16a34a" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <h2 className="font-semibold mb-3">Engagement by SDG</h2>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="sdg" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="likes" name="Likes" fill="#2563eb" />
                  <Bar dataKey="bookmarks" name="Bookmarks" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 lg:col-span-2">
            <h2 className="font-semibold mb-3">Posts count per SDG</h2>
            <div className="overflow-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-zinc-200 dark:border-zinc-800">
                    <th className="py-2 pr-4">SDG</th>
                    <th className="py-2 pr-4">Views</th>
                    <th className="py-2 pr-4">Likes</th>
                    <th className="py-2 pr-4">Bookmarks</th>
                    <th className="py-2 pr-4">Posts</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map(row => (
                    <tr key={row.sdg} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="py-2 pr-4">{row.sdg}</td>
                      <td className="py-2 pr-4">{row.views}</td>
                      <td className="py-2 pr-4">{row.likes}</td>
                      <td className="py-2 pr-4">{row.bookmarks}</td>
                      <td className="py-2 pr-4">{row.postsCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
