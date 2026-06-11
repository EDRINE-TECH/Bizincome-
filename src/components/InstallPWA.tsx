import React, { useState, useEffect } from 'react';
import { Download, X, Share } from 'lucide-react';

export function InstallPWA() {
  const [supportsPWA, setSupportsPWA] = useState(false);
  const [promptInstall, setPromptInstall] = useState<any>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true) {
      setIsInstalled(true);
      return;
    }

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIos(isIOSDevice);
    
    // For iOS, we just show standard instructions if Safari (since there's no beforeinstallprompt)
    if (isIOSDevice) {
      const isSafari = /safari/.test(userAgent) && !/chrome|crios|android/.test(userAgent);
      if (isSafari) {
        setSupportsPWA(true);
      }
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setSupportsPWA(true);
      setPromptInstall(e);
    };

    window.addEventListener('beforeinstallprompt', handler);
    
    // Listen for successful install
    window.addEventListener('appinstalled', () => {
      setSupportsPWA(false);
      setIsInstalled(true);
      console.log('App was successfully installed');
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const onClick = (evt: React.MouseEvent<HTMLButtonElement>) => {
    evt.preventDefault();
    if (!promptInstall) {
      return;
    }
    promptInstall.prompt();
    promptInstall.userChoice.then((choiceResult: { outcome: string }) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('User accepted the install prompt');
        setSupportsPWA(false);
      } else {
        console.log('User dismissed the install prompt');
      }
    });
  };

  if (!supportsPWA || isDismissed || isInstalled) {
    return null;
  }

  return (
    <div className="fixed bottom-20 left-0 right-0 mx-auto max-w-md px-4 z-[9999] animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl border border-gray-100 p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-100 p-2.5 rounded-full text-blue-600 shrink-0">
            <Download size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">Install BizIncome</h3>
            <p className="text-xs text-gray-500 flex flex-col gap-1">
              {isIos ? (
                <span className="flex items-center flex-wrap">
                  Tap <Share className="w-3 h-3 mx-1 inline" /> then "Add to Home Screen"
                </span>
              ) : (
                <span>Add to home screen for quick access & offline use</span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2 pl-2">
          {!isIos && (
            <button
              onClick={onClick}
              className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm whitespace-nowrap"
            >
              Install
            </button>
          )}
          <button
            onClick={() => setIsDismissed(true)}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition shrink-0"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
