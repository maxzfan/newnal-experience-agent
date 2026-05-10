export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full md:w-[375px] bg-white rounded-3xl shadow-2xl overflow-hidden border-8 border-gray-900">
        <div className="w-full bg-white min-h-screen">
          {children}
        </div>
      </div>
    </div>
  );
}
