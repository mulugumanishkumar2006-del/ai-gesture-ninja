import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

export interface WebcamState {
  hasPermission: boolean | null;
  error: string | null;
  isLoading: boolean;
  stream: MediaStream | null;
}

export function useWebcam(
  videoRef: RefObject<HTMLVideoElement | null>,
  onStreamReady?: (stream: MediaStream) => void
): WebcamState {
  const [state, setState] = useState<WebcamState>({
    hasPermission: null,
    error: null,
    isLoading: false,
    stream: null,
  });

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    const video = videoRef.current;

    async function startCamera() {
      setState(prev => ({ ...prev, isLoading: true }));
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 60, min: 30 },
            facingMode: 'user', // front camera
          },
        });

        activeStream = stream;
        setState({
          hasPermission: true,
          error: null,
          isLoading: false,
          stream,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(err => {
              console.error('Failed to autoplay webcam feed:', err);
            });
          };
        }

        if (onStreamReady) {
          onStreamReady(stream);
        }
      } catch (err: any) {
        console.error('Webcam permission request failed:', err);
        let errorMsg = 'Could not access camera. Please check permissions.';
        if (err.name === 'NotAllowedError') {
          errorMsg = 'Camera permission denied. Please allow access in browser settings.';
        } else if (err.name === 'NotFoundError') {
          errorMsg = 'No camera found on this device.';
        }

        setState({
          hasPermission: false,
          error: errorMsg,
          isLoading: false,
          stream: null,
        });
      }
    }

    startCamera();

    // Cleanup tracks on unmount
    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
      if (video) {
        video.srcObject = null;
      }
    };
  }, [videoRef]);

  return state;
}
