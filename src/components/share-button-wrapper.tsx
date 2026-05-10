'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ShareCircleSheet } from '@/components/share-circle-sheet';
import { newnal } from '@/lib/newnal/client';
import { showSuccessToast, showErrorToast } from '@/lib/toast';

interface ShareButtonWrapperProps {
  experienceName: string;
  rationale: string;
}

export function ShareButtonWrapper({
  experienceName,
  rationale,
}: ShareButtonWrapperProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  // Bind rationale to the share handler closure
  const handleShare = async (targetDid: string) => {
    try {
      const circleTitle = `LifeScore: ${experienceName}`;
      const presetKey = 'official.only.text.260423';
      const placeholders = {
        text_message: rationale,
      };

      await newnal.sendTemplateCircle({
        targetDid,
        title: circleTitle,
        presetKey,
        placeholders,
      });

      showSuccessToast('Circle sent to Personal AI!');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send circle';
      showErrorToast(`Error: ${message}`);
      throw error;
    }
  };

  return (
    <>
      <Button onClick={() => setSheetOpen(true)} className="px-6">
        Share via Newnal
      </Button>
      <ShareCircleSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        experienceName={experienceName}
        onShare={handleShare}
      />
    </>
  );
}
