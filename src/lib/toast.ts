/**
 * Simple browser-native toast notifications
 * Fallback if shadcn/ui toast is not available
 */

interface ToastOptions {
  duration?: number;
}

export function showToast(message: string, options: ToastOptions = {}) {
  const { duration = 3000 } = options;

  // For now, use a simple approach
  // In production, this could integrate with shadcn/ui Toast or sonner
  const event = new CustomEvent('toast', {
    detail: { message, type: 'info', duration },
  });
  window.dispatchEvent(event);

  // Also log for development
  console.log('[Toast]', message);
}

export function showSuccessToast(message: string, options: ToastOptions = {}) {
  const event = new CustomEvent('toast', {
    detail: { message, type: 'success', duration: options.duration || 3000 },
  });
  window.dispatchEvent(event);
  console.log('[Toast Success]', message);
}

export function showErrorToast(message: string, options: ToastOptions = {}) {
  const event = new CustomEvent('toast', {
    detail: { message, type: 'error', duration: options.duration || 5000 },
  });
  window.dispatchEvent(event);
  console.error('[Toast Error]', message);
}
