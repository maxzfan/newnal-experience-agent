'use client';

import { useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createAndScoreExperience } from './actions';
import { EnjoymentSlider } from '@/components/enjoyment-slider';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px',
  fontSize: '16px',
  borderRadius: '10px',
  boxSizing: 'border-box',
  background: 'rgba(7, 5, 15, 0.55)',
  border: '1px solid var(--border-subtle)',
  color: 'var(--text-primary)',
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  color: 'var(--text-primary)',
  fontWeight: 600,
  fontSize: '14px',
  marginBottom: '6px',
};

const fieldGroupStyle: React.CSSProperties = {
  marginBottom: '20px',
};

export default function NewExperiencePage() {
  const searchParams = useSearchParams();
  const prefillImageUrl = searchParams.get('imageUrl');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(prefillImageUrl);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: searchParams.get('name') ?? '',
    category: searchParams.get('category') ?? 'restaurant',
    tags: searchParams.get('tags') ?? '',
    cost: searchParams.get('cost') ?? '',
    socialShape: searchParams.get('socialShape') ?? 'solo',
    startTime: searchParams.get('startTime') ?? new Date().toISOString().slice(0, 16),
    userEnjoyment: 7,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      let imageUrl: string | null = null;
      if (imageFile) {
        const uploadData = new FormData();
        uploadData.append('file', imageFile);
        const res = await fetch('/api/upload', { method: 'POST', body: uploadData });
        if (!res.ok) throw new Error('Image upload failed');
        const json = await res.json();
        imageUrl = json.url;
      } else if (prefillImageUrl) {
        imageUrl = prefillImageUrl;
      }

      const formDataObj = new FormData();
      formDataObj.append('name', formData.name);
      formDataObj.append('category', formData.category);
      formDataObj.append('tags', formData.tags);
      formDataObj.append('cost', formData.cost);
      formDataObj.append('socialShape', formData.socialShape);
      formDataObj.append('startTime', formData.startTime);
      formDataObj.append('userEnjoyment', String(formData.userEnjoyment));
      if (imageUrl) formDataObj.append('imageUrl', imageUrl);

      await createAndScoreExperience(formDataObj);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create experience');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <div className="px-5 pt-7 pb-4">
        <a
          href="/"
          className="text-sm inline-block mb-3"
          style={{ color: 'var(--text-muted)' }}
        >
          ← Back
        </a>
        <h1
          className="text-3xl"
          style={{
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-syne), ui-serif, Georgia, serif',
            fontWeight: 500,
            letterSpacing: '-0.01em',
          }}
        >
          New experience
        </h1>
        <p
          className="text-sm mt-1"
          style={{ color: 'var(--text-muted)' }}
        >
          Tell Omni what you did. We&rsquo;ll score it.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-8">
        <form onSubmit={handleSubmit}>
          <div
            style={fieldGroupStyle}
            className="rounded-2xl p-4"
          >
            <div
              className="rounded-2xl p-4"
              style={{
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <label style={{ ...labelStyle, marginBottom: 12 }}>
                How much did you enjoy it?
              </label>
              <EnjoymentSlider
                value={formData.userEnjoyment}
                onChange={(v) =>
                  setFormData({ ...formData, userEnjoyment: v })
                }
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Image picker */}
          <div style={fieldGroupStyle}>
            <label style={labelStyle}>Photo (optional)</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              disabled={isLoading}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setImageFile(file);
                if (file) {
                  const url = URL.createObjectURL(file);
                  setImagePreview(url);
                } else {
                  setImagePreview(null);
                }
              }}
            />
            {imagePreview ? (
              <div style={{ position: 'relative' }}>
                <div
                  className="w-full rounded-xl overflow-hidden"
                  style={{ height: 180, cursor: 'pointer' }}
                  onClick={() => !isLoading && fileInputRef.current?.click()}
                >
                  <img
                    src={imagePreview}
                    alt="Preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }}
                  />
                </div>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    background: 'rgba(7,5,15,0.75)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-muted)',
                    borderRadius: 8,
                    padding: '2px 8px',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Remove
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  ...inputStyle,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  height: 80,
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  fontSize: 14,
                }}
              >
                <span style={{ fontSize: 20 }}>+</span> Add photo
              </button>
            )}
          </div>

          <div style={fieldGroupStyle}>
            <label htmlFor="name" style={labelStyle}>
              Experience name
            </label>
            <input
              id="name"
              type="text"
              placeholder="e.g., Dinner at Mario's"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
              disabled={isLoading}
              style={inputStyle}
            />
          </div>

          <div style={fieldGroupStyle}>
            <label htmlFor="category" style={labelStyle}>
              Category
            </label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              disabled={isLoading}
              style={inputStyle}
            >
              <option value="restaurant">Restaurant</option>
              <option value="cafe">Cafe</option>
              <option value="gym">Gym</option>
              <option value="bar">Bar</option>
              <option value="travel">Travel</option>
              <option value="activity">Activity</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div style={fieldGroupStyle}>
            <label htmlFor="tags" style={labelStyle}>
              Tags (comma-separated)
            </label>
            <input
              id="tags"
              type="text"
              placeholder="e.g., Italian, fine-dining, romantic"
              value={formData.tags}
              onChange={(e) =>
                setFormData({ ...formData, tags: e.target.value })
              }
              disabled={isLoading}
              style={inputStyle}
            />
          </div>

          <div style={fieldGroupStyle}>
            <label htmlFor="cost" style={labelStyle}>
              Cost ($)
            </label>
            <input
              id="cost"
              type="number"
              placeholder="e.g., 85.50"
              value={formData.cost}
              onChange={(e) =>
                setFormData({ ...formData, cost: e.target.value })
              }
              disabled={isLoading}
              style={inputStyle}
            />
          </div>

          <div style={fieldGroupStyle}>
            <label htmlFor="socialShape" style={labelStyle}>
              Social setting
            </label>
            <select
              id="socialShape"
              value={formData.socialShape}
              onChange={(e) =>
                setFormData({ ...formData, socialShape: e.target.value })
              }
              disabled={isLoading}
              style={inputStyle}
            >
              <option value="solo">Solo</option>
              <option value="pair">Pair</option>
              <option value="small_group">Small Group (3-5)</option>
              <option value="large_group">Large Group (6+)</option>
            </select>
          </div>

          <div style={fieldGroupStyle}>
            <label htmlFor="startTime" style={labelStyle}>
              When
            </label>
            <input
              id="startTime"
              type="datetime-local"
              value={formData.startTime}
              onChange={(e) =>
                setFormData({ ...formData, startTime: e.target.value })
              }
              disabled={isLoading}
              style={inputStyle}
            />
          </div>

          {error && (
            <div
              className="rounded-lg p-3 mb-4 text-sm"
              style={{
                background: 'rgba(255, 143, 177, 0.10)',
                border: '1px solid var(--accent-rose)',
                color: 'var(--accent-rose)',
              }}
            >
              {error}
            </div>
          )}

          <div className="flex gap-3 mt-2">
            <button
              type="submit"
              disabled={isLoading}
              style={{
                flex: 1,
                background: isLoading
                  ? 'rgba(165, 133, 255, 0.25)'
                  : 'linear-gradient(135deg, var(--accent-amber) 0%, var(--accent-purple) 100%)',
                color: isLoading ? 'var(--text-muted)' : '#0c0820',
                fontWeight: 700,
                padding: '14px',
                fontSize: '15px',
                border: 'none',
                borderRadius: '12px',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                boxShadow: isLoading
                  ? 'none'
                  : '0 0 24px rgba(245, 168, 107, 0.45)',
                transition: 'all 0.2s',
              }}
            >
              {isLoading ? 'Creating…' : 'Create & score'}
            </button>
            <a href="/" style={{ flex: 1, textDecoration: 'none' }}>
              <button
                type="button"
                disabled={isLoading}
                style={{
                  width: '100%',
                  background: 'rgba(165, 133, 255, 0.10)',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  padding: '14px',
                  fontSize: '15px',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '12px',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                Cancel
              </button>
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}
