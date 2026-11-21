import { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';

export interface SelfieCameraProps {
  /** Recibe la foto sacada, lista para tratarse como cualquier archivo adjuntado. */
  readonly onCapture: (file: File) => void;
  readonly onClose: () => void;
}

const CAMERA_ERROR =
  'No pudimos acceder a la cámara. Revisá los permisos del navegador o adjuntá una foto desde tus archivos.';

/**
 * Cámara en vivo para sacarse la selfie en el momento desde la computadora (o el celular), sin
 * depender del atributo `capture`, que en escritorio abre el selector de archivos.
 */
export function SelfieCamera({ onCapture, onClose }: SelfieCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(CAMERA_ERROR);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }
        setIsReady(true);
      } catch {
        if (!cancelled) setError(CAMERA_ERROR);
      }
    };

    void start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const capture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      setError(CAMERA_ERROR);
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError(CAMERA_ERROR);
          return;
        }
        onCapture(new File([blob], 'selfie.jpg', { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.92,
    );
  };

  return (
    <div data-testid="selfie-camera" className="mt-3">
      {error ? (
        <p role="alert" className="text-sm font-medium text-brand-danger-ink">
          {error}
        </p>
      ) : (
        <div className="mx-auto h-52 w-full max-w-lg overflow-hidden rounded-lg bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            aria-label="Vista en vivo de la cámara"
            // Vista espejada, como un espejo; la foto se guarda sin espejar.
            style={{ transform: 'scaleX(-1)' }}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {!error && (
          <button
            type="button"
            disabled={!isReady}
            onClick={capture}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Sacar foto
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-brand-line px-3 py-2 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          Cerrar cámara
        </button>
      </div>
    </div>
  );
}
