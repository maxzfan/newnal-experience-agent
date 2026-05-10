import { BottomTabBar } from '@/components/bottom-tab-bar';

export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex items-center justify-center h-screen p-4"
      style={{ background: 'white' }}
    >
      <div
        className="relative w-full md:w-[390px] rounded-[2.5rem] overflow-hidden"
        style={{
          height: 'calc(100vh - 2rem)',
          maxHeight: 844,
          background: 'var(--bg-base)',
          border: '8px solid #1a1530',
          boxShadow:
            '0 25px 60px -10px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(165, 133, 255, 0.15), inset 0 0 60px rgba(165, 133, 255, 0.04)',
        }}
      >
        <div
          className="w-full h-full flex flex-col"
          style={{
            background: 'var(--gradient-frame-glow), var(--bg-base)',
          }}
        >
          <div className="flex-1 overflow-y-auto relative">
            {children}
          </div>
          <BottomTabBar />
        </div>
      </div>
    </div>
  );
}
