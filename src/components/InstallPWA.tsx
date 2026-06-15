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
    <div className="fixed top-4 left-0 right-0 mx-auto max-w-lg px-4 z-[9999] animate-fade-in animate-in slide-in-from-top-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-5 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-full text-blue-600 dark:text-blue-400 shrink-0">
            <Download size={24} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white text-base">Install BizIncome App</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {isIos ? (
                <span className="flex items-center flex-wrap">
                  Tap <Share className="w-4 h-4 mx-1 inline" /> then "Add to Home Screen"
                </span>
              ) : (
                <span>Add to home screen for faster, offline access</span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3 pl-3">
          {!isIos && (
            <button
              onClick={onClick}
              className="bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition shadow-md shadow-blue-600/20 whitespace-nowrap"
            >
              Install App
            </button>
          )}
          <button
            onClick={() => setIsDismissed(true)}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition shrink-0"
          >
            <X size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
