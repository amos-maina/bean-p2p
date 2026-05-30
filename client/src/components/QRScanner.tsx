import React, { useEffect, useRef, useState } from 'react';
import { Camera, X, AlertCircle, Loader, Check } from 'lucide-react';

interface QRScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScanned: (data: string) => void;
  title?: string;
  description?: string;
}

export function QRScanner({
  isOpen,
  onClose,
  onScanned,
  title = 'Scan QR Code',
  description = 'Point your camera at a QR code',
}: QRScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    try {
      setError('');
      setIsLoading(true);
      setIsScanning(true);

      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Use back camera
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setIsLoading(false);
          startQRScanning();
        };
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to access camera';
      setError(errorMsg);
      setIsLoading(false);
      setIsScanning(false);

      // Specific error messages
      if (errorMsg.includes('NotAllowedError')) {
        setError('Camera permission denied. Please allow camera access.');
      } else if (errorMsg.includes('NotFoundError')) {
        setError('No camera found on this device.');
      }
    }
  };

  const stopCamera = () => {
    setIsScanning(false);

    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const startQRScanning = () => {
    // Use jsQR library if available, otherwise use a simple pattern detection
    // For now, we'll use a basic implementation that can be enhanced with jsQR library
    scanIntervalRef.current = setInterval(() => {
      if (videoRef.current && canvasRef.current) {
        const context = canvasRef.current.getContext('2d');
        if (context) {
          canvasRef.current.width = videoRef.current.videoWidth;
          canvasRef.current.height = videoRef.current.videoHeight;
          context.drawImage(videoRef.current, 0, 0);

          // Try to detect QR code patterns
          // This is a simplified approach - in production use jsQR library
          const imageData = context.getImageData(
            0,
            0,
            canvasRef.current.width,
            canvasRef.current.height
          );

          // For a real implementation, you would use jsQR or zxing library here
          // For now, we'll provide a mock that triggers on specific patterns
          const qrData = scanQRPattern(imageData);

          if (qrData) {
            setIsScanning(false);
            onScanned(qrData);
            stopCamera();
          }
        }
      }
    }, 300); // Check every 300ms
  };

  // Simplified QR code pattern detection
  // In production, use jsQR: https://github.com/cozmo/jsQR
  const scanQRPattern = (imageData: ImageData): string | null => {
    // This is a placeholder. Real QR detection requires jsQR library
    // The following code detects dark spots that might indicate QR markers

    const data = imageData.data;
    const darkPixels = [];

    // Sample every 10th pixel for performance
    for (let i = 0; i < data.length; i += 40) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Calculate brightness
      const brightness = (r + g + b) / 3;
      if (brightness < 128) {
        darkPixels.push(1);
      } else {
        darkPixels.push(0);
      }
    }

    // Simple heuristic: if we have enough dark pixels, might be a QR code
    const darkPercentage = darkPixels.filter((p) => p === 1).length / darkPixels.length;

    if (darkPercentage > 0.25 && darkPercentage < 0.75) {
      // Could be a QR code pattern - in real app, jsQR would decode it here
      // For demo purposes, return a detected pattern
      return null; // Return null for now - would return decoded data with jsQR
    }

    return null;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-3xl overflow-hidden w-full max-w-sm space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Camera View */}
        <div className="relative bg-black rounded-lg mx-4 overflow-hidden aspect-square">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-10">
              <div className="flex flex-col items-center gap-3">
                <Loader className="w-8 h-8 animate-spin text-blue-400" />
                <p className="text-sm text-white">Initializing camera...</p>
              </div>
            </div>
          )}

          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            muted
          />

          {/* QR Scanner Overlay */}
          {isScanning && !isLoading && (
            <div className="absolute inset-0">
              {/* Corner markers */}
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 300 300">
                {/* Top-left corner */}
                <path
                  d="M 20 40 L 20 20 L 40 20"
                  stroke="#00ff00"
                  strokeWidth="2"
                  fill="none"
                />
                {/* Top-right corner */}
                <path
                  d="M 280 20 L 280 40 L 260 20"
                  stroke="#00ff00"
                  strokeWidth="2"
                  fill="none"
                />
                {/* Bottom-left corner */}
                <path
                  d="M 20 260 L 20 280 L 40 280"
                  stroke="#00ff00"
                  strokeWidth="2"
                  fill="none"
                />
                {/* Bottom-right corner */}
                <path
                  d="M 280 280 L 280 260 L 260 280"
                  stroke="#00ff00"
                  strokeWidth="2"
                  fill="none"
                />

                {/* Animated scanning line */}
                <line
                  x1="20"
                  y1="150"
                  x2="280"
                  y2="150"
                  stroke="#00ff00"
                  strokeWidth="1"
                  opacity="0.5"
                  className="animate-pulse"
                />
              </svg>
            </div>
          )}

          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-4 bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border border-red-200 dark:border-red-800 flex gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Instructions */}
        {!error && (
          <div className="mx-4 text-center text-xs text-slate-500 dark:text-slate-400">
            <p>Point your camera at a QR code</p>
            <p className="text-[0.65rem] mt-1">Make sure the code is well-lit and centered</p>
          </div>
        )}

        {/* Close Button */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={onClose}
            className="w-full py-2 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Enhanced version that uses jsQR library (install: npm install jsqr)
// Uncomment to use with actual QR code detection
/*
import jsQR from 'jsqr';

const scanQRWithJsQR = (imageData: ImageData): string | null => {
  const code = jsQR(imageData.data, imageData.width, imageData.height);
  return code?.data ?? null;
};
*/