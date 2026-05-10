'use client';

import { useState, useRef } from 'react';
import { newnal } from '@/lib/newnal/client';
import { showSuccessToast, showErrorToast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

interface PersonalAI {
  did: string;
  name: string;
}

interface ShareButtonWrapperProps {
  experienceName: string;
  rationale: string;
}

export function ShareButtonWrapper({ experienceName, rationale }: ShareButtonWrapperProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PersonalAI[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDid, setSelectedDid] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleSearch = async (value: string) => {
    setQuery(value);
    setSelectedDid(null);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (!value.trim()) { setResults([]); return; }
    setLoading(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await newnal.searchPersonalAIs({ query: value });
        const ais = response.personal_ai || [];
        setResults(ais.map((ai: any) => ({ did: ai.ai_did, name: ai.ai_name || ai.ai_did })));
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  const handleSend = async () => {
    if (!selectedDid) return;
    setSharing(true);
    try {
      await newnal.sendTemplateCircle({
        targetDid: selectedDid,
        title: `LifeScore: ${experienceName}`,
        presetKey: 'official.only.text.260423',
        placeholders: { text_message: rationale },
      });
      showSuccessToast('Circle sent to Personal AI!');
      setOpen(false);
      setQuery('');
      setResults([]);
      setSelectedDid(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send circle';
      showErrorToast(`Error: ${message}`);
    } finally {
      setSharing(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setQuery('');
    setResults([]);
    setSelectedDid(null);
  };

  return (
    <>
      {/* Send icon button */}
      <button
        onClick={() => setOpen(true)}
        className="p-2 rounded-full hover:bg-slate-100 transition text-slate-600 hover:text-slate-900"
        aria-label="Share via Newnal"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 2L11 13" />
          <path d="M22 2L15 22L11 13L2 9L22 2Z" />
        </svg>
      </button>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={handleClose}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h2 className="text-base font-semibold">Share via Newnal</h2>
              <p className="text-sm text-slate-500">
                Send &quot;{experienceName}&quot; to a Personal AI
              </p>
            </div>

            <Input
              placeholder="Search for a Personal AI..."
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              disabled={sharing}
              autoFocus
            />

            {loading && <p className="text-xs text-slate-500 text-center">Searching...</p>}

            {results.length > 0 ? (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {results.map((ai) => (
                  <Card
                    key={ai.did}
                    className={`p-3 cursor-pointer transition ${
                      selectedDid === ai.did ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                    onClick={() => setSelectedDid(ai.did)}
                  >
                    <p className="font-medium text-sm">{ai.name}</p>
                    <p className="text-xs text-slate-400 truncate">{ai.did}</p>
                  </Card>
                ))}
              </div>
            ) : query && !loading ? (
              <p className="text-sm text-slate-500 text-center">No results found</p>
            ) : !query ? (
              <p className="text-sm text-slate-500 text-center">Search to find Personal AIs</p>
            ) : null}

            <Button onClick={handleSend} disabled={!selectedDid || sharing} className="w-full">
              {sharing ? 'Sending...' : 'Send Circle'}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
