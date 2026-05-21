import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Power, AlertOctagon, HelpCircle, CheckCircle, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import { socket } from '../services/socket';

const intersectionNames = {
  '1': 'Times Square (Intersection 1)',
  '2': 'Washington Square (Intersection 2)',
  '3': 'Empire State (Intersection 3)',
  '4': 'Brooklyn Bridge (Intersection 4)'
};

const Signals = () => {
  const { user } = useSelector((state) => state.auth);
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isAuthorized = user?.role === 'Admin' || user?.role === 'Traffic Controller';

  useEffect(() => {
    // 1. Fetch initial states
    const fetchSignals = async () => {
      try {
        const res = await api.get('/traffic/signals');
        setSignals(res.data);
      } catch (err) {
        setError('Failed to fetch traffic signal statuses.');
      } finally {
        setLoading(false);
      }
    };

    fetchSignals();

    // 2. Setup socket listeners
    socket.connect();

    socket.on('signalsUpdate', (updatedSignals) => {
      setSignals(updatedSignals);
    });

    socket.on('signalOverride', (overrideData) => {
      setSignals((prev) => 
        prev.map((sig) => 
          sig.intersectionId === overrideData.intersectionId 
            ? { ...sig, status: overrideData.status, timer: overrideData.timer, manualOverride: overrideData.manualOverride }
            : sig
        )
      );
      showTemporarySuccess(`Signal at Intersection ${overrideData.intersectionId} overridden to ${overrideData.status}!`);
    });

    return () => {
      socket.off('signalsUpdate');
      socket.off('signalOverride');
    };
  }, []);

  const showTemporarySuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleOverride = async (intersectionId, status, forceRelease = false) => {
    if (!isAuthorized) return;
    setError('');

    try {
      const body = forceRelease 
        ? { manualOverride: false, timer: 30 } 
        : { status, timer: 45, manualOverride: true };

      await api.put(`/traffic/signals/${intersectionId}/override`, body);
    } catch (err) {
      setError(`Failed to apply signal override: ${err.response?.data?.message || err.message}`);
    }
  };

  const getStatusColor = (status) => {
    if (status === 'GREEN') return 'text-success bg-success/10 border-success/30';
    if (status === 'YELLOW') return 'text-warning bg-warning/10 border-warning/30';
    return 'text-danger bg-danger/10 border-danger/30';
  };

  const getLightBg = (light, currentStatus) => {
    if (light === 'RED') {
      return currentStatus === 'RED' ? 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.7)]' : 'bg-red-950 opacity-30';
    }
    if (light === 'YELLOW') {
      return currentStatus === 'YELLOW' ? 'bg-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.7)]' : 'bg-yellow-950 opacity-30';
    }
    if (light === 'GREEN') {
      return currentStatus === 'GREEN' ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.7)]' : 'bg-green-950 opacity-30';
    }
    return '';
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
            <Cpu className="text-accent h-7 w-7 sm:h-8 sm:w-8 animate-pulse" /> Adaptive Traffic Light Control
          </h1>
        </div>

        {/* Auth Notice */}
        <div className={`p-3 rounded-lg border ${
          isAuthorized ? 'bg-success/5 border-success/20 text-success' : 'bg-warning/5 border-warning/20 text-warning'
        } flex items-center gap-2 text-sm`}>
          {isAuthorized ? (
            <>
              <CheckCircle className="h-4 w-4" />
              <span>Diagnostic Level: <strong>Override Enabled</strong></span>
            </>
          ) : (
            <>
              <ShieldAlert className="h-4 w-4" />
              <span>Read-Only Portal (Controller Auth Required)</span>
            </>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-danger/20 border border-danger/40 text-danger text-sm p-4 rounded-xl mb-6 text-center"
          >
            {error}
          </motion.div>
        )}
        {success && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-success/20 border border-success/40 text-success text-sm p-4 rounded-xl mb-6 text-center font-bold"
          >
            {success}
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <span className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin"></span>
          <p className="text-gray-500 font-medium">Fetching City Signal Grid...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {signals.map((sig) => (
            <motion.div
              key={sig.intersectionId}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-secondary p-6 rounded-2xl border border-gray-800 flex flex-col md:flex-row gap-6 items-center justify-between shadow-lg relative overflow-hidden"
            >
              {sig.manualOverride && (
                <div className="absolute top-0 right-0 bg-warning text-primary text-[10px] font-bold font-mono px-3 py-1 uppercase rounded-bl-lg tracking-wider flex items-center gap-1 shadow-md">
                  <AlertOctagon className="h-3 w-3" /> Overridden
                </div>
              )}

              {/* Left Column: Intersection Detail & Status Light Box */}
              <div className="flex items-center gap-6 w-full md:w-auto">
                {/* 3-Aspect Vertical Traffic Light */}
                <div className="bg-black border border-gray-800 p-2.5 rounded-2xl flex flex-col gap-3 shadow-inner">
                  <div className={`w-8 h-8 rounded-full transition-all duration-300 ${getLightBg('RED', sig.status)}`} />
                  <div className={`w-8 h-8 rounded-full transition-all duration-300 ${getLightBg('YELLOW', sig.status)}`} />
                  <div className={`w-8 h-8 rounded-full transition-all duration-300 ${getLightBg('GREEN', sig.status)}`} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {intersectionNames[sig.intersectionId] || `Intersection ${sig.intersectionId}`}
                  </h2>
                  <p className="text-gray-500 text-xs mt-0.5">ID: {sig.intersectionId} | GPS Node Connected</p>
                  
                  <div className="flex gap-2 items-center mt-3">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold border font-mono ${getStatusColor(sig.status)}`}>
                      {sig.status}
                    </span>
                    <span className="text-gray-400 font-mono text-sm font-bold flex items-center gap-1 bg-primary/40 px-2 py-0.5 rounded border border-gray-800">
                      ⏱ {sig.timer}s
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Dynamic Controller Actions */}
              <div className="flex flex-col gap-2 w-full md:w-48 bg-primary/20 p-4 rounded-xl border border-gray-800/80">
                <p className="text-[10px] text-gray-500 font-mono uppercase tracking-wider text-center mb-1">
                  Manual Preemption
                </p>
                
                <button
                  disabled={!isAuthorized}
                  onClick={() => handleOverride(sig.intersectionId, 'GREEN')}
                  className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer transition-all border ${
                    !isAuthorized 
                      ? 'bg-gray-900 border-gray-800 text-gray-600 opacity-40 cursor-not-allowed'
                      : sig.status === 'GREEN' && sig.manualOverride
                        ? 'bg-success text-primary border-success shadow-[0_0_10px_rgba(34,197,94,0.3)]'
                        : 'bg-transparent text-success border-success/40 hover:bg-success/15'
                  }`}
                >
                  Force Green
                </button>

                <button
                  disabled={!isAuthorized}
                  onClick={() => handleOverride(sig.intersectionId, 'RED')}
                  className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer transition-all border ${
                    !isAuthorized 
                      ? 'bg-gray-900 border-gray-800 text-gray-600 opacity-40 cursor-not-allowed'
                      : sig.status === 'RED' && sig.manualOverride
                        ? 'bg-danger text-primary border-danger shadow-[0_0_10px_rgba(239,68,68,0.3)]'
                        : 'bg-transparent text-danger border-danger/40 hover:bg-danger/15'
                  }`}
                >
                  Force Red
                </button>

                {sig.manualOverride && (
                  <button
                    disabled={!isAuthorized}
                    onClick={() => handleOverride(sig.intersectionId, null, true)}
                    className="w-full py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all bg-warning/20 border border-warning text-warning hover:bg-warning hover:text-primary flex items-center justify-center gap-1 mt-1"
                  >
                    <Power className="h-3 w-3" /> Release Control
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Signals;
