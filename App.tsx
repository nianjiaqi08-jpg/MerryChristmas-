import React, { useState } from 'react';
import { Scene } from './components/Scene';
import WebcamController from './components/WebcamController';
import { useTreeStore } from './store';
import { TreeState } from './types';

// Luxury Button Component
const LuxuryButton: React.FC<{ onClick: () => void; children: React.ReactNode; active?: boolean }> = ({ onClick, children, active }) => (
    <button 
        onClick={onClick}
        className={`
            px-8 py-3 
            border-2 
            font-display tracking-widest uppercase font-bold text-sm
            transition-all duration-300
            ${active 
                ? 'bg-luxury-gold text-luxury-dark border-luxury-gold shadow-[0_0_20px_rgba(255,215,0,0.6)]' 
                : 'bg-transparent text-luxury-gold border-luxury-gold hover:bg-luxury-gold/10'
            }
        `}
    >
        {children}
    </button>
);

const App: React.FC = () => {
  const { treeState, setTreeState, toggleCameraControl, useCameraControl, setRotationOffset, setUnleashFactor } = useTreeStore();
  const [instructionsOpen, setInstructionsOpen] = useState(true);

  // Mouse interaction for "Hand Movement" simulation if camera is off
  const handleMouseMove = (e: React.MouseEvent) => {
      if (useCameraControl) return;
      const x = (e.clientX / window.innerWidth) * 2 - 1; // -1 to 1
      setRotationOffset(-x); 
  };
  
  // Hold to unleash simulation
  const handleMouseDown = () => {
      if (useCameraControl) return;
      setTreeState(TreeState.CHAOS);
      setUnleashFactor(1);
  };

  const handleMouseUp = () => {
      if (useCameraControl) return;
      setTreeState(TreeState.FORMED);
      setUnleashFactor(0);
  };

  return (
    <div 
        className="w-full h-full relative font-serif select-none"
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchEnd={handleMouseUp}
    >
      <Scene />
      <WebcamController />

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 md:p-12">
        
        {/* Header */}
        <div className="flex flex-col items-center pointer-events-auto z-10">
            <h1 className="text-4xl md:text-6xl text-luxury-gold font-display text-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                The Grand Tree
            </h1>
            <div className="h-px w-32 bg-luxury-gold mt-4 mb-2"></div>
            <p className="text-luxury-goldLight text-xs md:text-sm tracking-[0.3em] uppercase opacity-80">
                Official 2024 Interactive Experience
            </p>
        </div>

        {/* Instructions / Status */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
            {treeState === TreeState.CHAOS ? (
                 <h2 className="text-6xl md:text-8xl text-transparent bg-clip-text bg-gradient-to-b from-white to-luxury-gold font-display animate-pulse opacity-50">
                    UNLEASHED
                 </h2>
            ) : null}
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-6 items-center justify-center pointer-events-auto z-10 pb-8">
            <LuxuryButton onClick={toggleCameraControl} active={useCameraControl}>
                {useCameraControl ? "Disable Vision" : "Enable Vision Control"}
            </LuxuryButton>
            
            <LuxuryButton onClick={() => setInstructionsOpen(!instructionsOpen)} active={instructionsOpen}>
                Guide
            </LuxuryButton>
        </div>
      </div>

      {/* Instructions Modal */}
      {instructionsOpen && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="max-w-md w-full border border-luxury-gold bg-[#0a0a0a] p-8 text-center relative shadow-[0_0_50px_rgba(255,215,0,0.2)]">
                  <button 
                    onClick={() => setInstructionsOpen(false)}
                    className="absolute top-4 right-4 text-luxury-gold hover:text-white"
                  >
                      ✕
                  </button>
                  <h3 className="text-2xl text-luxury-gold font-display mb-6">Interaction Guide</h3>
                  
                  <div className="space-y-6 text-luxury-goldLight font-light">
                      <div className="flex flex-col items-center">
                          <span className="text-4xl mb-2">🖐️ / 🖱️</span>
                          <p className="text-sm uppercase tracking-widest font-bold">Rotation</p>
                          <p className="text-sm opacity-70">Move your Hand (Vision Mode) or Mouse Left/Right to rotate the view.</p>
                      </div>
                      
                      <div className="h-px w-full bg-luxury-gold/30"></div>

                      <div className="flex flex-col items-center">
                          <span className="text-4xl mb-2">👋 / 🖱️👇</span>
                          <p className="text-sm uppercase tracking-widest font-bold">Unleash Chaos</p>
                          <p className="text-sm opacity-70">
                              <strong>Vision Mode:</strong> Wave your hand vigorously to explode the tree.<br/>
                              <strong>Mouse Mode:</strong> Click and Hold anywhere.
                          </p>
                      </div>
                  </div>

                  <div className="mt-8">
                      <LuxuryButton onClick={() => setInstructionsOpen(false)} active>
                          Enter Experience
                      </LuxuryButton>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default App;
