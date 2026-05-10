'use client';

import { useState } from 'react';
import { deleteExperienceAction } from '@/app/experiences/delete-action';

interface DeleteExperienceButtonProps {
  experienceId: string;
  experienceName: string;
}

export function DeleteExperienceButton({ experienceId, experienceName }: DeleteExperienceButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteExperienceAction(experienceId);
    } catch (error) {
      console.error('Failed to delete:', error);
      setIsDeleting(false);
    }
  };

  if (showConfirm) {
    return (
      <div style={{
        backgroundColor: '#fee2e2',
        border: '2px solid #dc2626',
        borderRadius: '8px',
        padding: '12px',
        marginTop: '16px'
      }}>
        <p style={{ color: '#991b1b', fontWeight: 'bold', marginBottom: '12px' }}>
          Delete "{experienceName}"?
        </p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            style={{
              backgroundColor: '#dc2626',
              color: 'white',
              padding: '8px 16px',
              border: 'none',
              borderRadius: '6px',
              cursor: isDeleting ? 'not-allowed' : 'pointer',
              fontWeight: 'bold'
            }}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
          <button
            onClick={() => setShowConfirm(false)}
            disabled={isDeleting}
            style={{
              backgroundColor: '#6b7280',
              color: 'white',
              padding: '8px 16px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      style={{
        backgroundColor: '#ef4444',
        color: 'white',
        padding: '8px 16px',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
        fontWeight: 'bold',
        marginTop: '16px'
      }}
    >
      Delete Experience
    </button>
  );
}
