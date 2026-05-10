'use client';

import { useState } from 'react';
import { signInWithDid } from './actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function SignInPage() {
  const [did, setDid] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const result = await signInWithDid(did);
    if (result?.error) {
      setError(result.error);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-2">LifeScore</h1>
        <p className="text-gray-600 text-center mb-8">Enter your Personal AI DID to sign in</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="did">Personal AI DID</Label>
            <Input
              id="did"
              type="text"
              placeholder="e.g., did:key:..."
              value={did}
              onChange={(e) => setDid(e.target.value)}
              disabled={isLoading}
            />
          </div>

          {error && <div className="text-red-600 text-sm">{error}</div>}

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p className="text-xs text-gray-500 text-center mt-6">
          Your DID is stored in a secure, httpOnly cookie
        </p>
      </div>
    </div>
  );
}
