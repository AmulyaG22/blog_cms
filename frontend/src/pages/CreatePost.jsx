import { useRef, useState } from 'react';
import api from '../utils/api.js';
import ImageDropzone from '../components/ImageDropzone.jsx';
import { useEffect } from 'react';
import SDGTag from '../components/SDGTag.jsx';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const categories = ['Education','Environment','Health','Technology','Social Impact','Innovation','Sustainability','Community','Research','Policy'];

export default function CreatePost() {
  const [form, setForm] = useState({ title: '', content: '', categories: [], tags: '', status: 'published', sdgs: [] });
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [sdgOptions, setSdgOptions] = useState([]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/sdgs');
        setSdgOptions(res.data?.data?.sdgs || []);
      } catch {}
    })();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toggleCategory = (cat) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat) ? prev.categories.filter(c => c !== cat) : [...prev.categories, cat]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      let featuredImage;
      // If an image is selected, upload it first
      if (imageFile) {
        const fd = new FormData();
        fd.append('image', imageFile);
        const uploadRes = await api.post('/uploads/image', fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        featuredImage = uploadRes.data?.data?.url;
      }

      const payload = {
        ...form,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        ...(featuredImage ? { featuredImage } : {})
      };
      const res = await api.post('/posts', payload);
      setMessage('Post created!');
      setForm({ title: '', content: '', categories: [], tags: '', status: 'published', sdgs: [] });
      setImageFile(null);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold mb-4">Create Post</h1>
      {message && <div className="mb-3 text-sm text-gray-700">{message}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <input name="title" value={form.title} onChange={handleChange} placeholder="Title" className="w-full border rounded p-2" required />
        <div>
          <label className="block mb-1 font-medium">Content</label>
          <ReactQuill
            theme="snow"
            value={form.content}
            onChange={(html) => setForm(prev => ({ ...prev, content: html }))}
            modules={{
              toolbar: {
                container: [
                  [{ header: [1, 2, 3, false] }],
                  ['bold', 'italic', 'underline', 'strike'],
                  [{ list: 'ordered' }, { list: 'bullet' }],
                  ['link', 'image'],
                  ['clean']
                ],
                handlers: {
                  image: () => {
                    // Trigger hidden file input
                    fileInputRef.current?.click();
                  }
                }
              }
            }}
            className="bg-white"
          />
          {/* Hidden input for image upload */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const fd = new FormData();
                fd.append('image', file);
                const uploadRes = await api.post('/uploads/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                const url = uploadRes.data?.data?.url;
                if (url) {
                  const quill = document.querySelector('.ql-editor');
                  // Insert image by appending to content
                  setForm(prev => ({ ...prev, content: prev.content + `<p><img src="${url}" alt="image" /></p>` }));
                }
              } catch (err) {
                console.error('Inline image upload failed', err);
              } finally {
                e.target.value = '';
              }
            }}
          />
        </div>
        <div>
          <p className="mb-2 font-medium">SDGs</p>
          <div className="flex flex-wrap gap-2">
            {sdgOptions.map(s => (
              <SDGTag
                key={s.slug}
                label={s.title}
                active={form.sdgs.includes(s.slug)}
                onClick={() => setForm(prev => ({
                  ...prev,
                  sdgs: prev.sdgs.includes(s.slug)
                    ? prev.sdgs.filter(x => x !== s.slug)
                    : [...prev.sdgs, s.slug]
                }))}
              />
            ))}
          </div>
        </div>
        <div>
          <label className="block mb-1 font-medium">Featured Image</label>
          <ImageDropzone onFileSelected={setImageFile} />
        </div>
        <div>
          <p className="mb-2 font-medium">Categories</p>
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button type="button" key={cat} onClick={() => toggleCategory(cat)} className={`px-2 py-1 rounded border ${form.categories.includes(cat) ? 'bg-secondary text-white' : ''}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>
        <input name="tags" value={form.tags} onChange={handleChange} placeholder="Tags (comma separated)" className="w-full border rounded p-2" />
        <div>
          <label className="mr-2">Status</label>
          <select name="status" value={form.status} onChange={handleChange} className="border rounded p-2">
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <button disabled={loading} className="px-4 py-2 rounded bg-primary text-white hover:bg-green-600 disabled:opacity-50">
          {loading ? 'Creating...' : 'Create Post'}
        </button>
      </form>
    </div>
  );
}
