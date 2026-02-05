import { Link } from 'react-router-dom';

export default function PostCard({ post }) {
  return (
    <article className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden hover:shadow-md transition">
      {post.featuredImage && (
        <Link to={`/post/${post.slug}`} className="block group">
          <img
            src={post.featuredImage}
            alt={post.title}
            className="w-full h-44 object-cover group-hover:opacity-95"
            referrerPolicy="no-referrer"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
            loading="lazy"
          />
        </Link>
      )}
      <div className="p-4 flex flex-col gap-2">
        <h3 className="text-lg font-semibold mb-1 text-zinc-900 dark:text-white">
          <Link className="hover:text-primary" to={`/post/${post.slug}`}>{post.title}</Link>
        </h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-1">By {post.author?.firstName ? `${post.author.firstName} ${post.author.lastName}` : post.author?.username}</p>
        <p className="text-zinc-700 dark:text-zinc-300 line-clamp-3 mb-1">{post.excerpt}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          {(post.sdgs || []).slice(0,4).map(s => (
            <span key={s} className="px-2 py-0.5 rounded-full border border-primary/30 text-primary">{s}</span>
          ))}
          {(post.tags || []).slice(0,2).map(t => (
            <span key={t} className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded">#{t}</span>
          ))}
        </div>
      </div>
    </article>
  );
}

