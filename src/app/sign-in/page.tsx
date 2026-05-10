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
    <div className="flex flex-col items-center justify-center min-h-screen p-6">
      <div className="w-full max-w-md">
        <h1
          className="text-5xl text-center mb-2"
          style={{
            background:
              'linear-gradient(135deg, #f4f1ff 0%, #c8b8ff 45%, #f5a86b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            fontFamily: 'var(--font-syne), ui-serif, Georgia, serif',
            fontWeight: 500,
            letterSpacing: '-0.02em',
          }}
        >
          Omni
        </h1>
        <p
          className="text-center mb-8 text-sm"
          style={{ color: 'var(--text-muted)' }}
        >
          Enter your Personal AI DID to sign in
        </p>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl p-5"
          style={{
            background: 'var(--bg-glass)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="space-y-2">
            <Label
              htmlFor="did"
              style={{ color: 'var(--text-primary)' }}
            >
              Personal AI DID
            </Label>
            <Input
              id="did"
              type="text"
              placeholder="e.g., did:key:..."
              value={did}
              onChange={(e) => setDid(e.target.value)}
              disabled={isLoading}
              style={{
                background: 'rgba(7, 5, 15, 0.5)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {error && (
            <div
              className="text-sm"
              style={{ color: 'var(--accent-rose)' }}
            >
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full"
            style={{
              background:
                'linear-gradient(135deg, var(--accent-amber) 0%, var(--accent-purple) 100%)',
              color: '#0c0820',
              fontWeight: 600,
              border: 'none',
              boxShadow: '0 0 20px rgba(245, 168, 107, 0.35)',
            }}
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p
          className="text-xs text-center mt-6"
          style={{ color: 'var(--text-subtle)' }}
        >
          Your DID is stored in a secure, httpOnly cookie
        </p>
      </div>
    </div>
  );
}
