export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex items-center justify-center min-h-screen p-4"
      style={{ background: 'white' }}
    >
      <div
        className="relative w-full md:w-[390px] rounded-[2.5rem] overflow-hidden"
        style={{
          background: 'var(--bg-base)',
          border: '8px solid #1a1530',
          boxShadow:
            '0 25px 60px -10px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(165, 133, 255, 0.15), inset 0 0 60px rgba(165, 133, 255, 0.04)',
        }}
      >
        <div
          className="w-full min-h-screen relative"
          style={{
            background: 'var(--gradient-frame-glow), var(--bg-base)',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
