import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Camera } from "lucide-react";

type BarcodeScannerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDecoded: (text: string) => void;
};

/**
 * Scanner code-barres : import dynamique de html5-qrcode pour éviter de bloquer le bundle
 * et plantages au chargement de la page.
 */
const BarcodeScannerDialog = ({ open, onOpenChange, onDecoded }: BarcodeScannerDialogProps) => {
  const [mountId] = useState(() => `h5qr-${Math.random().toString(36).slice(2, 12)}`);
  const [error, setError] = useState<string | null>(null);
  const onDecodedRef = useRef(onDecoded);
  const onOpenChangeRef = useRef(onOpenChange);
  onDecodedRef.current = onDecoded;
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    if (!open) {
      setError(null);
      return;
    }

    setError(null);
    let cancelled = false;
    type Scanner = { stop: () => Promise<void>; clear: () => void };
    let scanner: Scanner | null = null;

    const stopScanner = async () => {
      if (!scanner) return;
      try {
        await scanner.stop();
        scanner.clear();
      } catch {
        /* déjà arrêté */
      }
      scanner = null;
    };

    const run = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        await new Promise((r) => setTimeout(r, 200));
        if (cancelled) return;
        const el = document.getElementById(mountId);
        if (!el) {
          setError("Zone de scan indisponible.");
          return;
        }

        const html5 = new Html5Qrcode(mountId);
        scanner = html5;

        const cameras = await Html5Qrcode.getCameras();
        if (!cameras.length) {
          setError("Aucune caméra détectée sur cet appareil.");
          await stopScanner();
          return;
        }

        const camId = cameras[cameras.length - 1]?.id ?? cameras[0].id;

        const onSuccess = (decodedText: string) => {
          if (cancelled) return;
          cancelled = true;
          void stopScanner();
          onDecodedRef.current(decodedText.trim());
          onOpenChangeRef.current(false);
        };

        // Priorité caméra arrière (évite l’effet miroir/inversé sur certains appareils).
        try {
          await html5.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 280, height: 140 } },
            onSuccess,
            () => {}
          );
        } catch {
          await html5.start(
            camId,
            { fps: 10, qrbox: { width: 280, height: 140 } },
            onSuccess,
            () => {}
          );
        }
      } catch {
        if (!cancelled) {
          setError("Impossible d’utiliser la caméra (permission refusée ou navigateur).");
          await stopScanner();
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
      void stopScanner();
    };
  }, [open, mountId]);

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setError(null);
        onOpenChange(v);
      }}
    >
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Scanner un code-barres
          </DialogTitle>
          <DialogDescription>
            Autorisez la webcam si le navigateur le demande. Compatible EAN / UPC / QR selon le navigateur.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2" role="alert">
            {error}
          </p>
        )}
        <div id={mountId} className="w-full min-h-[220px] rounded-xl overflow-hidden bg-muted" />
      </DialogContent>
    </Dialog>
  );
};

export default BarcodeScannerDialog;
