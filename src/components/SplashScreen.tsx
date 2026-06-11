import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
  isReady: boolean;
}

export function SplashScreen({ onComplete, isReady }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (isReady && progress < 100) {
      setProgress(100);
      setTimeout(onComplete, 300);
      return;
    }

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90 && !isReady) return 90; // Wait at 90% if not ready
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 200);
          return 100;
        }
        return prev + 15;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [onComplete, isReady, progress]);

  return (
    <div className="fixed inset-0 bg-white dark:bg-slate-900 z-[9999] flex flex-col items-center justify-center animate-in fade-in duration-300">
      <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-3xl flex items-center justify-center transform -rotate-3 mb-6 shadow-sm">
        <Building2 size={40} />
      </div>
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">BizIncome</h1>
      <p className="text-gray-500 dark:text-gray-400 font-medium mb-12 text-sm tracking-wide">
        Business Finance Tracker
      </p>

      <div className="w-64 max-w-[80vw]">
        <div className="h-1.5 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
          <div 
            className="h-full bg-[#1F66FF] rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-3 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">
          {progress < 100 ? 'Initializing Space...' : 'Ready'}
        </div>
      </div>
    </div>
  );
}
