import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api.js';
import CommentList from '../components/CommentList.jsx';
import CommentForm from '../components/CommentForm.jsx';
import { useAuth } from '../state/AuthContext.jsx';

export default function SinglePost() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentError, setCommentError] = useState(null);
  const { token, user } = useAuth();

  useEffect(() => {
    setLoading(true);
    api.get(`/posts/slug/${slug}`).then((res) => {
      setPost(res.data.data.post);
      return api.get(`/comments/post/${res.data.data.post._id}?limit=20`);
    }).then((res) => {
      setComments(res.data.data.comments);
    }).finally(() => setLoading(false));
  }, [slug]);

  const addComment = async ({ content }) => {
    if (!post) return;
    setCommentLoading(true);
    setCommentError(null);
    try {
      const res = await api.post(`/comments/${post._id}`, { content });
      setComments((prev) => [res.data.data.comment, ...prev]);
    } finally {
      setCommentLoading(false);
    }
  };

  const handleAddComment = async (payload) => {
    try {
      await addComment(payload);
    } catch (err) {
      // Surface helpful error messages
      const msg = err?.response?.data?.message
        || err?.response?.data?.errors?.[0]?.msg
        || (err?.response?.status === 401 ? 'Please login again to comment.' : 'Failed to post comment.');
      setCommentError(msg);
      // Optional: if unauthorized, you could trigger a logout flow
    }
  };

  if (loading) return <p>Loading...</p>;
  if (!post) return <p>Post not found</p>;

  // Owner/admin check supports both populated and unpopulated author
  const isOwnerOrAdmin = useMemo(() => {
    if (!user || !post) return false;
    if (user.role === 'admin') return true;
    const authorId = (post.author && typeof post.author === 'object') ? post.author._id : post.author;
    return authorId && String(authorId) === String(user._id);
  }, [user, post]);

  // Enhance content HTML: add lazy-loading and referrer policy to all images
  const contentHtml = (post.content || '').replace(/<img\s/gi, '<img loading="lazy" referrerpolicy="no-referrer" style="max-width:100%;height:auto;" ');

  return (
    <div className="space-y-6">
      <article className="max-w-none">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-3xl font-bold mb-2">{post.title}</h1>
          {isOwnerOrAdmin && (
            <div className="flex items-center gap-2">
              <button
                className="px-3 py-1.5 rounded-md border hover:bg-zinc-100 dark:hover:bg-zinc-800"
                onClick={() => navigate(`/post/${post.slug}/edit`)}
              >Edit</button>
              <button
                className="px-3 py-1.5 rounded-md border border-red-300 text-red-700 hover:bg-red-50"
                onClick={async () => {
                  if (!window.confirm('Delete this post? This action cannot be undone.')) return;
                  try {
                    await api.delete(`/posts/${post._id}`);
                    navigate('/');
                  } catch (e) {
                    alert(e?.response?.data?.message || 'Failed to delete post');
                  }
                }}
              >Delete</button>
            </div>
          )}
        </div>
        <p className="text-gray-600 mb-4">By {post.author?.firstName ? `${post.author.firstName} ${post.author.lastName}` : post.author?.username} • {post.readingTime} min read</p>
        {post.featuredImage && (
          <img
            src={post.featuredImage}
            alt={post.title}
            className="w-full rounded-lg mb-4 max-h-[420px] object-cover"
            referrerPolicy="no-referrer"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        )}
        <div className="prose prose-lg max-w-none">
          <div className="prose-img:rounded-lg" dangerouslySetInnerHTML={{ __html: contentHtml }} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(post.tags || []).map(t => <span key={t} className="px-2 py-0.5 bg-gray-100 rounded">#{t}</span>)}
        </div>
      </article>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Comments</h2>
        {commentError && (
          <div className="text-red-600 text-sm">{commentError}</div>
        )}
        {token ? (
          <CommentForm onSubmit={handleAddComment} loading={commentLoading} />
        ) : (
          <p className="text-gray-600">Login to comment.</p>
        )}
        <CommentList comments={comments} />
      </section>
    </div>
  );
}

