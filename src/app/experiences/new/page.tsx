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
    <div className="flex flex-col min-h-screen pb-20">
      <div className="sticky top-0 bg-white border-b z-10">
        <div className="p-4">
          <h1 className="text-2xl font-bold text-black">New Experience</h1>
          <p className="text-sm text-gray-700">Describe an experience to score</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-black font-semibold">Experience Name</Label>
            <Input
              id="name"
              placeholder="e.g., Dinner at Mario's"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category" className="text-black font-semibold">Category</Label>
            <select
              id="category"
              className="w-full px-3 py-2 border rounded-md bg-white text-black"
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
            <Label htmlFor="tags" className="text-black font-semibold">Tags (comma-separated)</Label>
            <Input
              id="tags"
              placeholder="e.g., Italian, fine-dining, romantic"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost" className="text-black font-semibold">Cost ($)</Label>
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
            <Label htmlFor="socialShape" className="text-black font-semibold">Social Setting</Label>
            <select
              id="socialShape"
              className="w-full px-3 py-2 border rounded-md bg-white text-black"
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
            <Label htmlFor="startTime" className="text-black font-semibold">When</Label>
            <Input
              id="startTime"
              type="datetime-local"
              value={formData.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              disabled={isLoading}
            />
          </div>

          {error && <div className="text-red-600 text-sm font-semibold">{error}</div>}

          <Button type="submit" disabled={isLoading} className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 text-lg">
            {isLoading ? 'Creating...' : 'Create & Score'}
          </Button>
        </form>
      </div>
    </div>
  );
}
