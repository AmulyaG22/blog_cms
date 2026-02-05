import { useState } from 'react';

export default function CommentForm({ onSubmit, loading }) {
  const [content, setContent] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    onSubmit({ content });
    setContent('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        className="w-full border rounded p-2"
        rows={3}
        placeholder="Add a comment..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <button disabled={loading} className="px-4 py-2 rounded bg-primary text-white hover:bg-green-600 disabled:opacity-50">
        {loading ? 'Posting...' : 'Post Comment'}
      </button>
    </form>
  );
}
