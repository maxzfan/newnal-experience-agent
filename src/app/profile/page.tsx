import { BottomTabBar } from '@/components/bottom-tab-bar';

export default async function ProfilePage() {
  return (
    <div className="flex flex-col min-h-screen pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10">
        <div className="p-4">
          <h1 className="text-2xl font-bold">Profile</h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4">
        <div className="text-center text-gray-600 mt-8">
          <p>Profile page coming soon</p>
        </div>
      </div>

      {/* Bottom Tab Bar */}
      <BottomTabBar />
    </div>
  );
}
