'use client';

import { useState, useRef } from 'react';
import { newnal } from '@/lib/newnal/client';
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

interface PersonalAI {
  did: string;
  name: string;
  avatar?: string;
}

interface ShareCircleSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  experienceName: string;
  onShare: (did: string) => Promise<void>;
}

export function ShareCircleSheet({
  open,
  onOpenChange,
  experienceName,
  onShare,
}: ShareCircleSheetProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PersonalAI[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDid, setSelectedDid] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleSearch = async (value: string) => {
    setQuery(value);
    setSelectedDid(null);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!value.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await newnal.searchPersonalAIs({ query: value });
        const ais = response.personal_ai || [];
        setResults(
          ais.map((ai) => ({
            did: ai.ai_did,
            name: ai.ai_name || ai.ai_did,
            avatar: ai.ai_avatar_image_url,
          }))
        );
      } catch (error) {
        console.error('Search failed:', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  const handleConfirm = async () => {
    if (!selectedDid) return;

    setSharing(true);
    try {
      await onShare(selectedDid);
      setQuery('');
      setResults([]);
      setSelectedDid(null);
      onOpenChange(false);
    } finally {
      setSharing(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:w-[600px] max-h-[90vh] rounded-t-2xl p-4 sm:p-6 flex flex-col overflow-hidden">
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Share via Newnal</h2>
          <p className="text-sm text-slate-600">
            Send &quot;{experienceName}&quot; to your Personal AI
          </p>
        </div>

        <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
          {/* Search Input */}
          <div>
            <Input
              placeholder="Search for a Personal AI..."
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full text-sm"
              disabled={sharing}
            />
            {loading && <p className="text-xs text-slate-500 mt-2">Searching...</p>}
          </div>

          {/* Results List */}
          <div className="space-y-2 overflow-y-auto flex-1 min-h-0">
            {results.length > 0 ? (
              results.map((ai) => (
                <Card
                  key={ai.did}
                  className={`p-3 cursor-pointer transition ${
                    selectedDid === ai.did
                      ? 'ring-2 ring-blue-500 bg-blue-50'
                      : 'hover:bg-slate-50'
                  }`}
                  onClick={() => setSelectedDid(ai.did)}
                >
                  <p className="font-medium text-sm">{ai.name}</p>
                  <p className="text-xs text-slate-500 truncate">{ai.did}</p>
                </Card>
              ))
            ) : query ? (
              <p className="text-sm text-slate-500 py-4 text-center">No results found</p>
            ) : (
              <p className="text-sm text-slate-500 py-4 text-center">
                Search to find Personal AIs
              </p>
            )}
          </div>

          {/* Confirm Button */}
          <div className="pt-3 border-t mt-auto">
            <Button
              onClick={handleConfirm}
              disabled={!selectedDid || sharing}
              className="w-full py-2 text-sm sm:py-6 sm:text-base"
            >
              {sharing ? 'Sending...' : 'Send Circle'}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
