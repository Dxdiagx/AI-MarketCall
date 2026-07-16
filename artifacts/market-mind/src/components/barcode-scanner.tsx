import { useEffect, useRef, useState, useCallback } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Camera, X, AlertCircle, Loader2 } from "lucide-react";

interface BarcodeScannerProps {
  open: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
}

export function BarcodeScanner({ open, onClose, onScan }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop(): void } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const stopScanner = useCallback(() => {
    try {
      controlsRef.current?.stop();
    } catch {}
    controlsRef.current = null;
  }, []);

  const startScanner = useCallback(async () => {
    if (!videoRef.current) return;
    setError(null);
    setLoading(true);

    try {
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result) => {
          if (result) {
            const text = result.getText();
            stopScanner();
            onScan(text);
            onClose();
          }
        }
      );
      controlsRef.current = controls;
      setLoading(false);
    } catch (err: any) {
      setLoading(false);
      if (err?.name === "NotAllowedError") {
        setError("Kamera izni reddedildi. Tarayıcı ayarlarından kamera iznini etkinleştirin.");
      } else if (err?.name === "NotFoundError") {
        setError("Kamera bulunamadı.");
      } else {
        setError("Kamera başlatılamadı: " + (err?.message ?? "Bilinmeyen hata"));
      }
    }
  }, [onScan, onClose, stopScanner]);

  useEffect(() => {
    if (!open) {
      stopScanner();
      return;
    }
    const t = setTimeout(startScanner, 200);
    return () => {
      clearTimeout(t);
      stopScanner();
    };
  }, [open, startScanner, stopScanner]);

  const handleClose = () => {
    stopScanner();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-sm p-0 overflow-hidden bg-background border-border/50 gap-0">
        <DialogHeader className="p-4 pb-3">
          <DialogTitle className="flex items-center gap-2 text-primary text-base">
            <Camera className="h-4 w-4" />
            Barkod Tara
          </DialogTitle>
        </DialogHeader>

        {/* Camera feed */}
        <div className="relative bg-black mx-4 rounded-xl overflow-hidden" style={{ aspectRatio: "1/1" }}>
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            autoPlay
            playsInline
            muted
          />

          {/* Loading spinner */}
          {loading && !error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
          )}

          {/* Scanning overlay with corner brackets */}
          {!loading && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="relative w-52 h-52">
                {/* Corners */}
                <span className="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-primary rounded-tl-md" />
                <span className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-primary rounded-tr-md" />
                <span className="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-primary rounded-bl-md" />
                <span className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-primary rounded-br-md" />
                {/* Scan line */}
                <span className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-0.5 bg-primary/80 animate-pulse shadow-[0_0_8px_rgba(14,165,233,0.8)]" />
              </div>
              <p className="text-white/80 text-xs mt-4 bg-black/60 px-3 py-1.5 rounded-full backdrop-blur">
                Barkodu çerçeve içine alın
              </p>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 bg-black/85">
              <AlertCircle className="h-10 w-10 text-destructive" />
              <p className="text-white text-sm text-center leading-relaxed">{error}</p>
              <Button size="sm" variant="outline" onClick={startScanner} className="mt-1">
                Tekrar Dene
              </Button>
            </div>
          )}
        </div>

        <div className="flex justify-center p-4">
          <Button variant="outline" onClick={handleClose} size="sm" className="gap-2 px-6">
            <X className="h-4 w-4" /> İptal
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
