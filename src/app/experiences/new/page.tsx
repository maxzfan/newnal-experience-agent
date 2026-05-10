'use client';

import { useState } from 'react';
import { createAndScoreExperience } from './actions';
import { EnjoymentSlider } from '@/components/enjoyment-slider';

export default function NewExperiencePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'restaurant',
    tags: '',
    cost: '',
    socialShape: 'solo',
    startTime: new Date().toISOString().slice(0, 16),
    userEnjoyment: 7,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const formDataObj = new FormData();
      formDataObj.append('name', formData.name);
      formDataObj.append('category', formData.category);
      formDataObj.append('tags', formData.tags);
      formDataObj.append('cost', formData.cost);
      formDataObj.append('socialShape', formData.socialShape);
      formDataObj.append('startTime', formData.startTime);
      formDataObj.append('userEnjoyment', String(formData.userEnjoyment));

      await createAndScoreExperience(formDataObj);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create experience');
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#fff' }}>
      <div style={{
        backgroundImage: 'linear-gradient(to right, rgb(37, 99, 235), rgb(29, 78, 216))',
        color: 'white',
        padding: '24px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
      }}>
        <h1 style={{ fontSize: '32px', fontWeight: 'bold', margin: 0 }}>LifeScore</h1>
        <p style={{ color: 'rgb(191, 219, 254)', marginTop: '8px' }}>Create a new experience</p>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        <form onSubmit={handleSubmit} style={{ maxWidth: '800px' }}>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', color: '#000', fontWeight: 'bold', fontSize: '18px', marginBottom: '8px' }}>
              Barring everything else, how much did you enjoy the experience?
            </label>
            <div style={{ padding: '16px', border: '2px solid #ccc', borderRadius: '8px', backgroundColor: '#fff' }}>
              <EnjoymentSlider
                value={formData.userEnjoyment}
                onChange={(v) => setFormData({ ...formData, userEnjoyment: v })}
                disabled={isLoading}
              />
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label htmlFor="name" style={{ display: 'block', color: '#000', fontWeight: 'bold', fontSize: '18px', marginBottom: '8px' }}>
              Experience Name
            </label>
            <input
              id="name"
              type="text"
              placeholder="e.g., Dinner at Mario's"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                color: '#000'
              }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label htmlFor="category" style={{ display: 'block', color: '#000', fontWeight: 'bold', fontSize: '18px', marginBottom: '8px' }}>
              Category
            </label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                color: '#000'
              }}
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

          <div style={{ marginBottom: '24px' }}>
            <label htmlFor="tags" style={{ display: 'block', color: '#000', fontWeight: 'bold', fontSize: '18px', marginBottom: '8px' }}>
              Tags (comma-separated)
            </label>
            <input
              id="tags"
              type="text"
              placeholder="e.g., Italian, fine-dining, romantic"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                color: '#000'
              }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label htmlFor="cost" style={{ display: 'block', color: '#000', fontWeight: 'bold', fontSize: '18px', marginBottom: '8px' }}>
              Cost ($)
            </label>
            <input
              id="cost"
              type="number"
              placeholder="e.g., 85.50"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                color: '#000'
              }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label htmlFor="socialShape" style={{ display: 'block', color: '#000', fontWeight: 'bold', fontSize: '18px', marginBottom: '8px' }}>
              Social Setting
            </label>
            <select
              id="socialShape"
              value={formData.socialShape}
              onChange={(e) => setFormData({ ...formData, socialShape: e.target.value })}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                color: '#000'
              }}
            >
              <option value="solo">Solo</option>
              <option value="pair">Pair</option>
              <option value="small_group">Small Group (3-5)</option>
              <option value="large_group">Large Group (6+)</option>
            </select>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label htmlFor="startTime" style={{ display: 'block', color: '#000', fontWeight: 'bold', fontSize: '18px', marginBottom: '8px' }}>
              When
            </label>
            <input
              id="startTime"
              type="datetime-local"
              value={formData.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                color: '#000'
              }}
            />
          </div>

          {error && (
            <div style={{
              backgroundColor: '#fee2e2',
              border: '2px solid #dc2626',
              color: '#991b1b',
              padding: '12px',
              borderRadius: '6px',
              fontWeight: 'bold',
              marginBottom: '24px'
            }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                flex: 1,
                backgroundImage: isLoading ? 'linear-gradient(to right, #9ca3af, #9ca3af)' : 'linear-gradient(to right, rgb(37, 99, 235), rgb(29, 78, 216))',
                color: 'white',
                fontWeight: 'bold',
                padding: '16px',
                fontSize: '18px',
                border: 'none',
                borderRadius: '8px',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                boxShadow: '0 10px 15px rgba(0, 0, 0, 0.1)',
                transition: 'all 0.2s',
                opacity: isLoading ? 0.7 : 1
              }}
              onMouseEnter={(e) => {
                if (!isLoading) {
                  (e.target as HTMLButtonElement).style.backgroundImage = 'linear-gradient(to right, rgb(29, 78, 216), rgb(25, 55, 178))';
                }
              }}
              onMouseLeave={(e) => {
                if (!isLoading) {
                  (e.target as HTMLButtonElement).style.backgroundImage = 'linear-gradient(to right, rgb(37, 99, 235), rgb(29, 78, 216))';
                }
              }}
            >
              {isLoading ? '⏳ Creating...' : '✨ Create & Score'}
            </button>
            <a href="/" style={{ flex: 1, textDecoration: 'none' }}>
              <button
                type="button"
                disabled={isLoading}
                style={{
                  width: '100%',
                  backgroundColor: '#6b7280',
                  color: 'white',
                  fontWeight: 'bold',
                  padding: '16px',
                  fontSize: '18px',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 10px 15px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.2s',
                  opacity: isLoading ? 0.7 : 1
                }}
                onMouseEnter={(e) => {
                  if (!isLoading) {
                    (e.currentTarget.style.backgroundColor = '#4b5563');
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isLoading) {
                    (e.currentTarget.style.backgroundColor = '#6b7280');
                  }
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
