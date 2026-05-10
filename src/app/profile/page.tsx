import { OmniHeader } from '@/components/omni-header';
import { BottomTabBar } from '@/components/bottom-tab-bar';

export default async function ProfilePage() {
  return (
    <div className="relative flex flex-col min-h-screen pb-28">
      <OmniHeader />

      <div className="flex-1 px-4">
        <div
          className="rounded-2xl p-8 text-center mt-4"
          style={{
            background: 'var(--bg-glass)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <h2
            className="text-lg font-semibold mb-2"
            style={{ color: 'var(--text-primary)' }}
          >
            Profile
          </h2>
          <p className="text-sm">Profile page coming soon</p>
        </div>
      </div>

      <BottomTabBar />
    </div>
  );
}
