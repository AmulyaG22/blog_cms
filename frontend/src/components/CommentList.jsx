export default function CommentList({ comments = [] }) {
  return (
    <div className="space-y-4">
      {comments.map(c => (
        <div key={c._id} className="border rounded p-3 bg-white">
          <div className="text-sm text-gray-600 mb-1">{c.author?.username || 'User'} • {new Date(c.createdAt).toLocaleString()}</div>
          <p>{c.content}</p>
        </div>
      ))}
      {comments.length === 0 && (
        <p className="text-gray-600">No comments yet.</p>
      )}
    </div>
  );
}
