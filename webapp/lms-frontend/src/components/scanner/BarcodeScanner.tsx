import { Html5QrcodeScanner } from "html5-qrcode";
import React, { useEffect, useRef } from "react";

interface ScannerProps {
  onScan: (decodedText: string, decodedResult: unknown) => void;
  onError?: (error: unknown) => void;
}

const BarcodeScanner: React.FC<ScannerProps> = ({ onScan, onError }) => {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    // Clear previous instance if exists
    if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error);
    }

    const scanner = new Html5QrcodeScanner(
      "reader",
      { 
          fps: 10, 
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
          showTorchButtonIfSupported: true
      },
      /* verbose= */ false
    );
    scannerRef.current = scanner;

    scanner.render((text, result) => {
        onScan(text, result);
        // Auto clear on success? Maybe let parent handle it
    }, (error) => {
        if (onError) onError(error);
    });

    return () => {
        if (scannerRef.current) {
            scannerRef.current.clear().catch(console.error);
        }
    };
  }, []);

  return <div id="reader" style={{ width: "100%" }}></div>;
};

export default BarcodeScanner;
