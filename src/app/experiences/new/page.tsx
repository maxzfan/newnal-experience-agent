'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createAndScoreExperience } from './actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function NewExperiencePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'restaurant',
    tags: '',
    cost: '',
    socialShape: 'solo',
    startTime: new Date().toISOString().slice(0, 16),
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

      await createAndScoreExperience(formDataObj);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create experience');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-white pb-24">
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 shadow-md">
        <h1 className="text-3xl font-bold">LifeScore</h1>
        <p className="text-blue-100 mt-1">Create a new experience</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-black font-bold text-lg">Experience Name</Label>
            <Input
              id="name"
              placeholder="e.g., Dinner at Mario's"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              disabled={isLoading}
              className="text-base p-3 border-2 border-gray-300"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category" className="text-black font-bold text-lg">Category</Label>
            <select
              id="category"
              className="w-full px-3 py-3 border-2 border-gray-300 rounded-md bg-white text-black text-base"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              disabled={isLoading}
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

          <div className="space-y-2">
            <Label htmlFor="tags" className="text-black font-bold text-lg">Tags (comma-separated)</Label>
            <Input
              id="tags"
              placeholder="e.g., Italian, fine-dining, romantic"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost" className="text-black font-bold text-lg">Cost ($)</Label>
            <Input
              id="cost"
              type="number"
              placeholder="e.g., 85.50"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="socialShape" className="text-black font-bold text-lg">Social Setting</Label>
            <select
              id="socialShape"
              className="w-full px-3 py-3 border-2 border-gray-300 rounded-md bg-white text-black text-base"
              value={formData.socialShape}
              onChange={(e) => setFormData({ ...formData, socialShape: e.target.value })}
              disabled={isLoading}
            >
              <option value="solo">Solo</option>
              <option value="pair">Pair</option>
              <option value="small_group">Small Group (3-5)</option>
              <option value="large_group">Large Group (6+)</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="startTime" className="text-black font-bold text-lg">When</Label>
            <Input
              id="startTime"
              type="datetime-local"
              value={formData.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="bg-red-100 border-2 border-red-600 text-red-800 p-3 rounded font-semibold">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-gray-300">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold py-4 px-6 rounded-lg text-lg shadow-lg transition"
            >
              {isLoading ? '⏳ Creating...' : '✨ Create & Score'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
