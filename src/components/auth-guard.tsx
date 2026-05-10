import { redirect } from 'next/navigation';
import { getCurrentDid } from '@/lib/auth';

export async function AuthGuard({
  children,
  allowPaths = ['/sign-in'],
}: {
  children: React.ReactNode;
  allowPaths?: string[];
}) {
  const did = await getCurrentDid();
  const pathname = new URL(globalThis.location?.href || '').pathname;
  
  if (!did && !allowPaths.includes(pathname)) {
    redirect('/sign-in');
  }

  return <>{children}</>;
}
