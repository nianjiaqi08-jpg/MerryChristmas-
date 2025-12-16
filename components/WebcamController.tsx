import React, { useEffect, useRef, useState } from 'react';
import { useTreeStore } from '../store';
import { TreeState } from '../types';

/**
 * A lightweight computer vision component.
 * Instead of loading heavy ML models (MediaPipe) which might break in this constrained environment,
 * we use a motion-density algorithm.
 * 
 * Logic:
 * 1. Capture difference between frames.
 * 2. High Movement (Waving hands widely) -> Interpreted as "Unleash/Chaos".
 * 3. Stillness (Closed/Steady hands) -> Interpreted as "Form Tree".
 * 4. Center of movement determines rotation.
 */
const WebcamController: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { setUnleashFactor, setRotationOffset, useCameraControl, setTreeState } = useTreeStore();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!useCameraControl) return;

    let animationFrameId: number;
    const constraints = { video: { width: 320, height: 240, facingMode: "user" } };

    const startVideo = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } catch (err) {
        console.error("Camera access denied:", err);
        setError("Camera access denied. Please allow camera or use Mouse mode.");
      }
    };

    startVideo();

    // CV Loop
    let lastImageData: ImageData | null = null;
    const threshold = 20; // Pixel diff threshold
    const motionSensitivity = 0.05; // Decay rate

    let currentMotionScore = 0;

    const processFrame = () => {
      if (!videoRef.current || !canvasRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      
      if (!ctx || video.readyState !== 4) {
        animationFrameId = requestAnimationFrame(processFrame);
        return;
      }

      // Draw video to canvas (small resolution for performance)
      const w = 64; // Low res for processing
      const h = 48;
      ctx.drawImage(video, 0, 0, w, h);
      
      const currentImageData = ctx.getImageData(0, 0, w, h);
      
      if (lastImageData) {
        let diffScore = 0;
        let diffXSum = 0;
        let diffPixels = 0;

        for (let i = 0; i < currentImageData.data.length; i += 4) {
          const rDiff = Math.abs(currentImageData.data[i] - lastImageData.data[i]);
          const gDiff = Math.abs(currentImageData.data[i+1] - lastImageData.data[i+1]);
          const bDiff = Math.abs(currentImageData.data[i+2] - lastImageData.data[i+2]);
          
          if ((rDiff + gDiff + bDiff) / 3 > threshold) {
            diffScore++;
            // Calculate X position of motion (0 to w)
            const pixelIndex = i / 4;
            const x = pixelIndex % w;
            diffXSum += x;
            diffPixels++;
          }
        }

        // Normalize score (0 to 1 based on percentage of screen moving)
        const frameMotion = Math.min(diffScore / (w * h * 0.1), 1); 
        
        // Smooth the motion score
        currentMotionScore = currentMotionScore * 0.9 + frameMotion * 0.1;

        // Determine State based on motion
        // If user is waving (High motion) -> Chaos
        // If user is still (Low motion) -> Form
        if (currentMotionScore > 0.15) {
             setTreeState(TreeState.CHAOS);
             setUnleashFactor(Math.min(currentMotionScore * 2, 1));
        } else {
             setTreeState(TreeState.FORMED);
             setUnleashFactor(Math.max(0, currentMotionScore));
        }

        // Determine Rotation based on where the movement is happening
        if (diffPixels > 0) {
           const avgX = diffXSum / diffPixels;
           const normalizedX = (avgX / w) * 2 - 1; // -1 to 1
           // Invert X because webcam is mirrored usually
           setRotationOffset(-normalizedX); 
        }
      }

      lastImageData = currentImageData;
      animationFrameId = requestAnimationFrame(processFrame);
    };

    animationFrameId = requestAnimationFrame(processFrame);

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [useCameraControl, setUnleashFactor, setTreeState, setRotationOffset]);

  if (!useCameraControl) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 border-2 border-luxury-gold bg-black rounded overflow-hidden shadow-[0_0_15px_rgba(255,215,0,0.5)]">
      {error ? (
        <div className="p-4 text-red-500 text-xs">{error}</div>
      ) : (
        <>
          <video ref={videoRef} className="w-32 h-24 object-cover transform scale-x-[-1]" muted playsInline />
          <canvas ref={canvasRef} width="64" height="48" className="hidden" />
          <div className="absolute top-0 left-0 w-full bg-luxury-gold/20 text-luxury-gold text-[8px] font-bold px-1 uppercase tracking-widest">
            Sensor Active
          </div>
          <div className="absolute bottom-0 w-full h-1 bg-gray-800">
             <div className="h-full bg-green-500 transition-all duration-100" style={{ width: `${useTreeStore.getState().unleashFactor * 100}%`}}></div>
          </div>
        </>
      )}
    </div>
  );
};

export default WebcamController;
