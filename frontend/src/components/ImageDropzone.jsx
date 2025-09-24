import { useCallback, useEffect, useRef, useState } from 'react';

export default function ImageDropzone({ onFileSelected, initialPreview = null }) {
  const [preview, setPreview] = useState(initialPreview);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    setPreview(initialPreview);
  }, [initialPreview]);

  const handleFiles = useCallback((files) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    setPreview(URL.createObjectURL(file));
    onFileSelected?.(file);
  }, [onFileSelected]);

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const browse = () => inputRef.current?.click();

  const removeImage = () => {
    setPreview(null);
    onFileSelected?.(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div>
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer ${isDragging ? 'border-secondary bg-blue-50' : 'border-gray-300'}`}
        onClick={browse}
      >
        {preview ? (
          <div className="relative">
            <img src={preview} alt="Preview" className="mx-auto max-h-56 object-contain rounded" />
            <div className="mt-2 flex items-center justify-center gap-2">
              <button type="button" onClick={browse} className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200">Change</button>
              <button type="button" onClick={removeImage} className="px-3 py-1 rounded bg-red-100 text-red-700 hover:bg-red-200">Remove</button>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-sm text-gray-600">Drag and drop an image here, or click to browse</p>
            <p className="text-xs text-gray-500 mt-1">JPG/PNG/GIF/WebP up to 5MB</p>
          </div>
        )}
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => handleFiles(e.target.files)} />
      </div>
    </div>
  );
}
