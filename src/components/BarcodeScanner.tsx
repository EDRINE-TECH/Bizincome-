import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode';
import { X, CameraOff } from 'lucide-react';

interface BarcodeScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

export function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const config = {
      fps: 10,
      qrbox: { width: 200, height: 100 },
      aspectRatio: 1.0,
      supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
      rememberLastUsedCamera: true
    };

    scannerRef.current = new Html5QrcodeScanner('reader', config, false);
    
    scannerRef.current.render(
      (decodedText) => {
        if (scannerRef.current) {
          scannerRef.current.clear().catch(console.error);
        }
        onScan(decodedText);
      },
      (errorMessage) => {
        if (errorMessage.includes("NotReadableError") || errorMessage.includes("Could not start video source")) {
          setError("Cannot access camera. Please ensure camera permissions are granted and no other app is using it.");
        }
        // Ignore frequent scan errors (e.g. no barcode found in frame)
      }
    );

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error);
      }
    };
  }, [onScan]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-xl">
      <div className="flex justify-between items-center p-3 sm:p-4 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 z-10">
        <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">Scan Barcode</h3>
        <button onClick={onClose} className="p-1.5 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
          <X size={18} />
        </button>
      </div>
      <div className="p-4 flex-1 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950">
        {error ? (
          <div className="text-center p-6 space-y-4">
            <CameraOff size={48} className="mx-auto text-gray-400 dark:text-gray-600" />
            <p className="text-red-500 text-sm font-medium">{error}</p>
          </div>
        ) : (
          <div className="w-full max-w-[280px] sm:max-w-[320px] mx-auto">
            <div id="reader" className="w-full rounded-2xl overflow-hidden shadow-inner border-[3px] border-gray-200 dark:border-gray-800 bg-black"></div>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-4 font-medium uppercase tracking-widest">
              Position inside the frame
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
