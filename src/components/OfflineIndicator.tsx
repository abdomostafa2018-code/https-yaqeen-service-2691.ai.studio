import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 sm:bottom-5 left-4 z-[70] inline-flex items-center gap-2 rounded-full bg-[#1D2421]/95 dark:bg-[#14533C] text-[#FAF7F0] border border-[#E2C27A]/35 px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#E2C27A] shrink-0" />
      <span>وضع بدون إنترنت — التطبيق يعمل من البيانات المحفوظة</span>
    </div>
  );
}
