import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Video, AlertTriangle, Crosshair, MapPin, Cpu, Eye } from 'lucide-react';
import api from '../services/api';
import { socket } from '../services/socket';

const cameras = [
  { id: 'CAM-1', location: 'Times Square North', status: 'Active' },
  { id: 'CAM-2', location: 'Washington Sq Park', status: 'Active' },
  { id: 'CAM-3', location: 'Empire State Blvd', status: 'Active' },
  { id: 'CAM-4', location: 'Brooklyn Bridge Entry', status: 'Active' },
];

const CCTVFeed = ({ cam, globalAlert }) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisData, setAnalysisData] = useState(null);

  const runAnalysis = async () => {
    setAnalyzing(true);
    setAnalysisData(null);
    try {
      const res = await api.post('/traffic/analyze-frame', { cameraId: cam.id });
      // Keep analyzing visual active for 1.2 seconds for rich aesthetics
      setTimeout(() => {
        setAnalysisData(res.data);
        setAnalyzing(false);
      }, 1200);
    } catch (err) {
      console.error('CCTV Analysis Error:', err);
      setAnalyzing(false);
    }
  };

  const getAlert = () => {
    if (analysisData?.critical_alerts?.length > 0) {
      return analysisData.critical_alerts[0];
    }
    if (globalAlert && globalAlert.cameraId === cam.id) {
      return globalAlert;
    }
    return null;
  };

  const activeAlert = getAlert();

  return (
    <div className="bg-secondary rounded-xl overflow-hidden border border-gray-800 relative group flex flex-col shadow-lg">
      {/* Video Container Aspect Ratio */}
      <div className="aspect-video bg-gradient-to-br from-gray-950 to-black relative overflow-hidden">
        
        {/* Live Indicator */}
        <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/75 px-2 py-1 rounded text-[10px] font-bold text-white z-10 border border-gray-800">
          <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></div> LIVE FEED
        </div>
        
        {/* Camera Name tag */}
        <div className="absolute top-4 right-4 bg-black/75 px-2 py-1 rounded text-[10px] font-mono text-gray-400 z-10 border border-gray-800">
          {cam.id}
        </div>

        {/* Dynamic Scanning Sweep Effect */}
        {analyzing && (
          <motion.div 
            initial={{ y: '-100%' }}
            animate={{ y: '100%' }}
            transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
            className="absolute left-0 w-full h-1 bg-accent shadow-[0_0_15px_#00E5FF] z-20"
          />
        )}

        {/* Render Bounding Boxes from YOLO Scan response */}
        {analysisData && !analyzing && (
          <div className="absolute inset-0 z-10 pointer-events-none">
            {analysisData.detections.map((det, idx) => {
              // Convert arbitrary bboxes to responsive layout percentages
              const top = (det.bbox[1] % 60) + 15;
              const left = (det.bbox[0] % 60) + 15;
              const width = (det.bbox[2] % 40) + 15;
              const height = (det.bbox[3] % 40) + 15;
              const isAlertObj = !!det.alert;

              return (
                <div 
                  key={idx}
                  className={`absolute border-2 ${isAlertObj ? 'border-danger bg-danger/10' : 'border-success bg-success/5'} flex flex-col justify-end p-0.5`}
                  style={{
                    top: `${top}%`,
                    left: `${left}%`,
                    width: `${width}%`,
                    height: `${height}%`
                  }}
                >
                  <span className={`text-[7px] font-extrabold text-white px-1 leading-none uppercase select-none ${
                    isAlertObj ? 'bg-danger' : 'bg-success'
                  }`}>
                    {det.alert ? det.alert : `${det.object} ${Math.floor(det.confidence * 100)}%`}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Render Global Broadcast alerts */}
        {!analysisData && activeAlert && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute top-1/4 left-1/4 w-1/2 h-1/2 border-2 border-danger bg-danger/10 flex flex-col justify-end p-2 z-10"
          >
            <div className="bg-danger text-white text-[9px] font-bold px-1 w-max uppercase tracking-wider animate-bounce">
              🚨 {activeAlert.alert}
            </div>
          </motion.div>
        )}

        {/* Default Grid Overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(transparent_95%,rgba(0,0,0,0.4))] pointer-events-none" />
        
        {/* CCTV Static crosshair styling */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-10 transition-opacity duration-300 pointer-events-none">
          <Crosshair className="text-white h-20 w-20" />
        </div>
      </div>

      <div className="p-4 bg-secondary flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
            <MapPin className="h-4 w-4 text-accent" />
            <span>{cam.location}</span>
          </div>
          {analysisData && (
            <span className="text-[10px] text-gray-500 font-mono mt-1">
              YOLO Count: <strong>{analysisData.total_vehicles} vehicles</strong> detected
            </span>
          )}
        </div>

        <button 
          onClick={runAnalysis}
          disabled={analyzing}
          className="bg-accent text-primary px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-accent/80 transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-40 self-end sm:self-auto"
        >
          <Cpu className="h-3.5 w-3.5" />
          {analyzing ? 'Scanning...' : 'YOLO Scan'}
        </button>
      </div>
    </div>
  );
};

const CCTV = () => {
  const [liveAlert, setLiveAlert] = useState(null);

  useEffect(() => {
    socket.connect();
    
    socket.on('cctvAlert', (data) => {
      // Broadcast alerts to a random camera
      const randomCam = cameras[Math.floor(Math.random() * cameras.length)].id;
      setLiveAlert({ ...data, cameraId: randomCam });
      
      // Clear broadcast alerts after 2.5s
      setTimeout(() => setLiveAlert(null), 2500);
    });

    return () => {
      socket.off('cctvAlert');
    };
  }, []);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
            <Video className="text-accent h-7 w-7 sm:h-8 sm:w-8 animate-pulse" /> AI CCTV Diagnostic Console
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {cameras.map(cam => (
          <motion.div 
            key={cam.id} 
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }}
          >
            <CCTVFeed cam={cam} globalAlert={liveAlert} />
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default CCTV;
