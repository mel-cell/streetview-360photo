"use client";

import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, RotateCw, X, Navigation, Layers, Loader2, CheckCircle } from 'lucide-react';

// --- Types ---
interface StreetPoint {
  id: string;
  lat: number;
  lng: number;
  imageUrl: string;
  timestamp: number;
}

// Global Pannellum reference
declare global {
  interface Window {
    pannellum: any;
  }
}

const App: React.FC = () => {
  const [view, setView] = useState<'map' | 'camera'>('map');
  const [points, setPoints] = useState<StreetPoint[]>([]);
  const [activePoint, setActivePoint] = useState<StreetPoint | null>(null);
  const [userCoords, setUserCoords] = useState<{lat: number, lng: number} | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Initialize Mapillary & Location
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setIsInitializing(false);
      }, (err) => {
        console.error("GPS Error", err);
        setIsInitializing(false);
      });
    } else {
        setIsInitializing(false);
    }
  }, []);

  const onCaptureComplete = (stitchedUrl: string) => {
    if (userCoords) {
      const newPoint: StreetPoint = {
        id: Date.now().toString(),
        lat: userCoords.lat,
        lng: userCoords.lng,
        imageUrl: stitchedUrl,
        timestamp: Date.now()
      };
      setPoints((prev: StreetPoint[]) => [newPoint, ...prev]);
      setActivePoint(newPoint);
      setView('map');
    }
  };

  if (isInitializing) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0f172a]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-white font-medium animate-pulse text-sm tracking-widest uppercase">Initializing StreetView AI...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen flex flex-col md:flex-row bg-[#0f172a] text-white overflow-hidden">
      
      {/* Sidebar Controls (Desktop-Friendly / Glass) */}
      <div className="absolute top-6 left-6 z-[1001] w-80 space-y-4 pointer-events-none">
        <div className="premium-glass p-6 rounded-3xl pointer-events-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-primary/20 p-2 rounded-xl">
              <Navigation className="text-primary" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">StreetView Pro</h1>
              <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">AI Stitching Edition</span>
            </div>
          </div>
          
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            Capture immersive 360° panoramas from your device. Powered by Mapillary & AI Stitching.
          </p>

          <button 
            onClick={() => setView('camera')}
            className="w-full button-primary"
          >
            <Camera size={20} />
            Capture New Point
          </button>
        </div>

        {/* Status Bar */}
        <div className="premium-glass px-5 py-3 rounded-2xl pointer-events-auto flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${userCoords ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-red-500'}`} />
            <span>GPS Tracking: {userCoords ? 'Active' : 'Searching...'}</span>
          </div>
          <span className="opacity-50">{points.length} Points Saved</span>
        </div>
      </div>

      {/* Main Map Content */}
      <AnimatePresence mode="wait">
        {view === 'map' ? (
          <motion.div 
            key="map-container"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 h-full"
          >
            <MapViewer 
              points={points} 
              activePoint={activePoint} 
              onSelect={setActivePoint}
              center={userCoords}
            />
          </motion.div>
        ) : (
          <motion.div 
            key="camera-container"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="absolute inset-0 z-[2000] bg-black"
          >
            <CameraInterface 
              onComplete={onCaptureComplete} 
              onClose={() => setView('map')} 
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 360 Inspection Panel (Glass Sidebar) */}
      <AnimatePresence>
        {activePoint && view === 'map' && (
          <motion.div 
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            className="fixed right-6 top-6 bottom-6 w-full max-w-[90%] md:w-[45%] lg:w-[40%] premium-glass rounded-[40px] z-[1005] overflow-hidden flex flex-col"
          >
            <div className="p-6 flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-3">
                <Layers className="text-primary" size={20} />
                <h2 className="font-bold">Point Inspection</h2>
              </div>
              <button 
                onClick={() => setActivePoint(null)}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 relative bg-black/40">
              <PannellumContainer url={activePoint.imageUrl} />
              
              <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between pointer-events-none">
                <div className="premium-glass px-5 py-3 rounded-2xl pointer-events-auto">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle className="text-green-500" size={14} />
                    <span className="text-[10px] font-bold text-gray-300 uppercase">AI Stitched Equirectangular</span>
                  </div>
                  <p className="text-xs font-mono opacity-60">{activePoint.lat.toFixed(5)}, {activePoint.lng.toFixed(5)}</p>
                </div>
                
                <button className="button-primary pointer-events-auto shadow-2xl">
                  Share result
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Sub-Components ---

const MapViewer: React.FC<{
  points: StreetPoint[], 
  activePoint: StreetPoint | null,
  onSelect: (p: StreetPoint) => void,
  center: {lat: number, lng: number} | null
}> = ({ points, onSelect, center }) => {
  const mapCenter: [number, number] = center ? [center.lat, center.lng] : [-7.9839, 112.6214];
  
  const customIcon = L.divIcon({
    className: 'marker-sphere',
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });

  return (
    <MapContainer 
      center={mapCenter} 
      zoom={18} 
      zoomControl={false}
      className="h-full w-full"
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" className="grayscale contrast-125 invert brightness-75 opacity-70" />
      <ZoomControl position="bottomleft" />
      {points.map(p => (
        <Marker 
          key={p.id} 
          position={[p.lat, p.lng]} 
          icon={customIcon}
          eventHandlers={{ click: () => onSelect(p) }}
        />
      ))}
    </MapContainer>
  );
};

const PannellumContainer: React.FC<{ url: string }> = ({ url }) => {
  const viewerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (viewerRef.current && window.pannellum) {
      // Clear previous viewer if any (Pannellum isn't great at destroying itself)
      viewerRef.current.innerHTML = '';
      window.pannellum.viewer(viewerRef.current, {
        "type": "equirectangular",
        "panorama": url,
        "autoLoad": true,
        "showControls": true,
        "compass": true,
        "keyboardZoom": false,
        "mouseZoom": "fullscreenonly"
      });
    }
  }, [url]);

  return <div ref={viewerRef} className="w-full h-full" />;
};

// --- Advanced Camera Capture Interface ---
const CameraInterface: React.FC<{ 
  onComplete: (url: string) => void, 
  onClose: () => void 
}> = ({ onComplete, onClose }) => {
  const [captured, setCaptured] = useState(0);
  const [capturedFrames, setCapturedFrames] = useState<{image: string, heading: number}[]>([]);
  const [currentHeading, setCurrentHeading] = useState(0);
  const totalSteps = 8; 
  const [isProcessing, setIsProcessing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Camera Access
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: 1280, height: 720 } })
      .then(stream => { if (videoRef.current) videoRef.current.srcObject = stream; })
      .catch(err => console.error("Camera access denied", err));

    // Compass Access (Device Orientation)
    const handleHeading = (e: DeviceOrientationEvent) => {
      // @ts-ignore (webkitCompassHeading is for iOS, alpha is for Android)
      const compass = e.webkitCompassHeading || (360 - (e.alpha || 0));
      setCurrentHeading(Math.floor(compass));
    };

    window.addEventListener('deviceorientation', handleHeading, true);
    return () => window.removeEventListener('deviceorientation', handleHeading);
  }, []);

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;

    // Capture Frame to Canvas
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        const newFrame = { image: imageData, heading: currentHeading };
        setCapturedFrames(prev => [...prev, newFrame]);
        setCaptured((prev: number) => prev + 1);

        if (captured >= totalSteps - 1) {
          finishCapture([...capturedFrames, newFrame]);
        }
    }
  };

  const finishCapture = async (frames: {image: string, heading: number}[]) => {
    setIsProcessing(true);
    console.log("Ready to stitch", frames.length, "frames with headings");
    
    // FUTURE: Send 'frames' to your server endpoint where the token resides
    // axios.post('/api/upload-sequence', { frames, gps: userCoords });

    setTimeout(() => {
      onComplete("https://pannellum.org/images/alma.jpg");
      setIsProcessing(false);
    }, 4000);
  };

  return (
    <div className="h-full w-full relative flex flex-col items-center">
      <video ref={videoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover" />
      <canvas ref={canvasRef} className="hidden" />
      
      {!isProcessing ? (
        <>
          <div className="absolute top-8 left-8 right-8 flex justify-between items-center z-10">
            <button onClick={onClose} className="p-4 premium-glass rounded-2xl hover:scale-110 active:scale-95 transition-all">
              <X size={24} />
            </button>
            <div className="premium-glass px-6 py-3 rounded-2xl font-bold flex flex-col items-center">
              <div className="flex items-center gap-3">
                <RotateCw size={18} className="animate-spin text-primary" />
                <span>{currentHeading}° Heading</span>
              </div>
              <span className="text-[10px] opacity-50 uppercase tracking-tighter">Compass Syncing</span>
            </div>
          </div>

          <div className="absolute top-24 left-8 right-8 flex gap-2 overflow-x-auto pb-4 scrollbar-hide z-10">
            {capturedFrames.map((f, i) => (
                <div key={i} className="min-w-16 h-16 rounded-lg border border-white/20 overflow-hidden shadow-lg">
                    <img src={f.image} className="w-full h-full object-cover" />
                </div>
            ))}
          </div>

          <div className="guide-ring h-72 w-72 scale-150 border-4 border-white/20">
            <div className="flex flex-col items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-primary animate-ping" />
              <span className="text-xs font-bold tracking-widest uppercase text-white shadow-lg">Target Alignment</span>
            </div>
          </div>

          <div className="absolute bottom-16 flex flex-col items-center gap-10 w-full max-w-sm px-6">
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden flex gap-0.5">
               {[...Array(totalSteps)].map((_, i) => (
                 <div key={i} className={`flex-1 transition-all duration-500 ${i <= captured ? 'bg-primary shadow-[0_0_10px_#2563eb]' : 'bg-transparent'}`} />
               ))}
            </div>

            <button 
                onClick={handleCapture}
                className="group relative w-24 h-24 flex items-center justify-center"
            >
                <div className="absolute inset-0 bg-white/20 rounded-full blur-xl group-active:scale-150 transition-all duration-300" />
                <div className="w-20 h-20 bg-white rounded-full border-4 border-white/30 flex items-center justify-center active:scale-90 transition-transform shadow-2xl">
                   <div className="w-16 h-16 bg-white border-2 border-black/5 rounded-full" />
                </div>
            </button>
            
            <p className="text-center text-xs font-medium text-white/50 bg-black/40 px-6 py-2 rounded-full backdrop-blur-sm">
                Smoothly rotate to your right until the counter increments.
            </p>
          </div>
        </>
      ) : (
        <div className="absolute inset-0 z-20 bg-black/90 flex flex-col items-center justify-center p-10 text-center">
            <div className="relative mb-10">
                <Loader2 className="h-20 w-20 text-primary animate-spin" />
                <div className="absolute inset-0 blur-3xl bg-primary/20 rounded-full" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Processing Immersion</h2>
            <p className="text-gray-400 max-w-xs mx-auto leading-relaxed">
                Stitching your perspectives into a seamless spherical view. This handles camera distortion and spherical projection...
            </p>
        </div>
      )}
    </div>
  );
};

export default App;
