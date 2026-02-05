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
  const [useBasicEditor, setUseBasicEditor] = useState(false);
  const [featuredImageUrl, setFeaturedImageUrl] = useState('');
  const [featuredUrlError, setFeaturedUrlError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/sdgs');
        setSdgOptions(res.data?.data?.sdgs || []);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    // reset url error when user changes the input
    setFeaturedUrlError(false);
  }, [featuredImageUrl]);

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
      const plainText = form.content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
      if (plainText.length < 50) {
        setMessage('Content must be at least 50 characters long');
        setLoading(false);
        return;
      }
      if (featuredImageUrl && featuredUrlError) {
        setMessage('Featured Image URL preview failed to load. Please use a valid image URL or upload a file.');
        setLoading(false);
        return;
      }
      let featuredImage;
      // If an image is selected, upload it first
      if (imageFile) {
        try {
          const fd = new FormData();
          fd.append('image', imageFile);
          const uploadRes = await api.post('/uploads/image', fd, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
          featuredImage = uploadRes.data?.data?.url;
        } catch (e) {
          setMessage('Failed to upload featured image. Please try a smaller file or different format.');
          setLoading(false);
          return;
        }
      } else if (featuredImageUrl) {
        const url = featuredImageUrl.trim();
        if (!/^https?:\/\//i.test(url)) {
          setMessage('Please provide a valid http(s) image URL.');
          setLoading(false);
          return;
        }
        try {
          const rehostRes = await api.post('/uploads/image-url', { url });
          featuredImage = rehostRes.data?.data?.url;
          if (!featuredImage) throw new Error('No URL returned');
        } catch (e) {
          setMessage('Failed to fetch image from URL. Please use a different link or upload the file.');
          setLoading(false);
          return;
        }
      }

      // Rehost all inline images in content
      let contentHtml = form.content;
      const imgSrcRegex = /<img[^>]*\ssrc=["']([^"']+)["'][^>]*>/gi;
      const urls = new Set();
      let m;
      while ((m = imgSrcRegex.exec(contentHtml)) !== null) {
        if (m[1]) urls.add(m[1]);
      }
      if (urls.size) {
        const map = new Map();
        for (const u of urls) {
          try {
            const re = await api.post('/uploads/image-url', { url: u });
            const newUrl = re.data?.data?.url;
            if (!newUrl) throw new Error('No URL');
            map.set(u, newUrl);
          } catch (e) {
            setMessage(`Failed to fetch inline image: ${u}. Please use a different link or upload the file.`);
            setLoading(false);
            return;
          }
        }
        // Replace all occurrences
        for (const [oldUrl, newUrl] of map.entries()) {
          contentHtml = contentHtml.split(oldUrl).join(newUrl);
        }
      }

      const payload = {
        ...form,
        content: contentHtml,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        ...(featuredImage ? { featuredImage } : {})
      };
      const res = await api.post('/posts', payload);
      setMessage('Post created!');
      setForm({ title: '', content: '', categories: [], tags: '', status: 'published', sdgs: [] });
      setImageFile(null);
    } catch (err) {
      const apiMsg = err.response?.data?.message;
      const fieldErrors = err.response?.data?.errors;
      if (Array.isArray(fieldErrors) && fieldErrors.length) {
        setMessage(`${apiMsg || 'Validation failed'}: ` + fieldErrors.map(e => `${e.param}: ${e.msg}`).join('; '));
      } else {
        setMessage(apiMsg || 'Failed to create post');
      }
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
          <div className="flex items-center justify-between">
            <label className="block mb-1 font-medium">Content</label>
            <button type="button" onClick={() => setUseBasicEditor(v => !v)} className="text-sm text-blue-600 underline">
              {useBasicEditor ? 'Use rich editor' : 'Use basic editor'}
            </button>
          </div>
          {useBasicEditor ? (
            <textarea
              value={form.content}
              onChange={(e) => setForm(prev => ({ ...prev, content: e.target.value }))}
              className="w-full border rounded p-2 min-h-[200px]"
              placeholder="Write your content here..."
            />
          ) : (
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
                    image: async () => {
                      const url = window.prompt('Paste image URL');
                      if (url && typeof url === 'string') {
                        try {
                          const rehostRes = await api.post('/uploads/image-url', { url });
                          const finalUrl = rehostRes.data?.data?.url || url;
                          setForm(prev => ({ ...prev, content: prev.content + `<p><img src="${finalUrl}" alt="image" /></p>` }));
                        } catch {
                          setForm(prev => ({ ...prev, content: prev.content + `<p><img src="${url}" alt="image" /></p>` }));
                        }
                        return;
                      }
                      fileInputRef.current?.click();
                    }
                  }
                }
              }}
              className="bg-white border"
            />
          )}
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
          <div className="grid gap-2">
            <ImageDropzone onFileSelected={setImageFile} />
            <input
              type="url"
              value={featuredImageUrl}
              onChange={(e) => setFeaturedImageUrl(e.target.value)}
              className="w-full border rounded p-2"
              placeholder="Or paste an image URL (https://...)"
            />
            {featuredImageUrl ? (
              <div className="mt-1">
                <img
                  src={featuredImageUrl}
                  alt="Featured preview"
                  className="max-h-56 rounded border object-contain"
                  onError={(e) => { e.currentTarget.alt = 'Failed to load preview. URL may be invalid or blocked.'; setFeaturedUrlError(true); }}
                />
                {featuredUrlError && (
                  <div className="text-sm text-red-600 mt-1">Preview failed to load. This URL may not be a direct image. Try another link or upload a file.</div>
                )}
              </div>
            ) : null}
          </div>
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
