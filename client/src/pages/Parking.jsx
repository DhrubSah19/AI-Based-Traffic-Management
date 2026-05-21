import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ParkingCircle, Navigation, X, CheckCircle, Sparkles, AlertCircle } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { socket } from '../services/socket';

const Parking = () => {
  const [parkingZones, setParkingZones] = useState([
    { id: 'Zone A', capacity: 50, occupied: 35 },
    { id: 'Zone B', capacity: 150, occupied: 120 },
    { id: 'Zone C', capacity: 200, occupied: 90 },
  ]);

  const [slots, setSlots] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Load / Seed Slots
  useEffect(() => {
    const occupiedIndices = [
      0, 1, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15, 16, 17, 19, 
      20, 21, 23, 24, 26, 27, 28, 30, 31, 32, 33, 35, 36, 37, 
      39, 40, 41, 43, 44, 46
    ];
    
    const storedSlots = localStorage.getItem('parking_grid_slots');
    let activeSlots = [];
    if (storedSlots) {
      activeSlots = JSON.parse(storedSlots);
    } else {
      activeSlots = Array.from({ length: 50 }).map((_, i) => ({
        id: `P${i + 1}`,
        isOccupied: occupiedIndices.includes(i),
        isReserved: false
      }));
      localStorage.setItem('parking_grid_slots', JSON.stringify(activeSlots));
    }
    setSlots(activeSlots);
  }, []);

  // Synchronize Zone A occupied count with interactive slots state
  useEffect(() => {
    if (slots.length === 0) return;
    
    const zoneAOccupied = slots.filter(s => s.isOccupied || s.isReserved).length;
    setParkingZones(prev => prev.map(zone => {
      if (zone.id === 'Zone A') {
        return { ...zone, capacity: 50, occupied: zoneAOccupied };
      }
      return zone;
    }));
  }, [slots]);

  // Handle Socket Updates
  useEffect(() => {
    socket.connect();
    
    socket.on('parkingUpdate', (data) => {
      if (data.zones) {
        setParkingZones(prev => {
          const zoneA = prev.find(z => z.id === 'Zone A') || { id: 'Zone A', capacity: 50, occupied: 35 };
          return data.zones.map(z => {
            if (z.id === 'Zone A') {
              return zoneA; // keep Zone A synced with interactive slots
            }
            return z;
          });
        });
      }
    });

    return () => {
      socket.off('parkingUpdate');
    };
  }, [slots]);

  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const handleSlotClick = (slot) => {
    if (slot.isOccupied) {
      addToast(`Slot ${slot.id} is occupied by another vehicle.`, 'error');
      return;
    }

    const updatedSlots = slots.map(s => {
      if (s.id === slot.id) {
        const nextReservedState = !s.isReserved;
        if (nextReservedState) {
          addToast(`Slot ${slot.id} successfully reserved! Space held.`, 'success');
        } else {
          addToast(`Reservation for Slot ${slot.id} cancelled.`, 'info');
        }
        return { ...s, isReserved: nextReservedState };
      }
      return s;
    });

    setSlots(updatedSlots);
    localStorage.setItem('parking_grid_slots', JSON.stringify(updatedSlots));
  };

  const COLORS = ['#FF3B30', '#34C759']; // Occupied (Red), Available (Green)

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
            <ParkingCircle className="text-accent h-7 w-7 sm:h-8 sm:w-8 animate-pulse" /> Smart Parking Management
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {parkingZones.map((zone, index) => {
          const available = zone.capacity - zone.occupied;
          const percentage = ((zone.occupied / zone.capacity) * 100).toFixed(1);
          
          const pieData = [
            { name: 'Occupied', value: zone.occupied },
            { name: 'Available', value: available }
          ];

          return (
            <motion.div 
              key={zone.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className="bg-secondary p-6 rounded-xl border border-gray-800 flex flex-col items-center shadow-lg relative overflow-hidden"
            >
              <h2 className="text-xl font-bold mb-2">{zone.id}</h2>
              <p className="text-gray-400 text-sm mb-4">Total Capacity: {zone.capacity}</p>
              
              <div className="h-48 w-full mb-4">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((entry, i) => (
                        <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                      itemStyle={{ color: '#FFF' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="w-full flex justify-between px-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-danger">{zone.occupied}</p>
                  <p className="text-xs text-gray-500 uppercase tracking-wider">Occupied</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-success">{available}</p>
                  <p className="text-xs text-gray-500 uppercase tracking-wider">Available</p>
                </div>
              </div>

              <div className="w-full mt-6 bg-gray-800 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-500 ${percentage > 85 ? 'bg-danger' : percentage > 50 ? 'bg-warning' : 'bg-success'}`} 
                  style={{ width: `${percentage}%` }}
                ></div>
              </div>
              <p className="text-xs mt-2 text-gray-400 text-right w-full">{percentage}% Full</p>
            </motion.div>
          );
        })}
      </div>
      
      {/* 2D Parking Grid Simulation */}
      <div className="mt-8 bg-secondary p-6 rounded-xl border border-gray-800 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Navigation className="h-5 w-5 text-accent" /> Live Parking Grid & Reservation (Zone A)
          </h3>
          {/* Legend */}
          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-success/20 border border-success" />
              <span className="text-success">Available</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-accent/25 border border-accent" />
              <span className="text-accent">Reserved (You)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-danger/20 border border-danger" />
              <span className="text-danger">Occupied</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-10 gap-3">
          {slots.map((slot) => {
            const isReserved = slot.isReserved;
            const isOccupied = slot.isOccupied;

            return (
              <motion.button 
                key={slot.id} 
                whileHover={!isOccupied ? { scale: 1.05 } : {}}
                whileTap={!isOccupied ? { scale: 0.95 } : {}}
                onClick={() => handleSlotClick(slot)}
                className={`h-14 rounded-xl flex flex-col items-center justify-center border font-mono transition-all duration-300 relative shadow-sm ${
                  isOccupied 
                    ? 'bg-danger/10 border-danger/30 text-danger opacity-40 cursor-not-allowed' 
                    : isReserved 
                      ? 'bg-accent/20 border-accent text-accent shadow-[0_0_12px_rgba(0,229,255,0.2)] font-bold animate-pulse cursor-pointer' 
                      : 'bg-success/10 border-success/30 text-success hover:bg-success/20 hover:border-success cursor-pointer'
                }`}
              >
                {isOccupied ? (
                  <CarIcon />
                ) : isReserved ? (
                  <>
                    <Sparkles className="h-3 w-3 mb-0.5 text-accent animate-spin" />
                    <span className="text-[10px] tracking-tight">{slot.id}</span>
                  </>
                ) : (
                  <span className="text-xs font-extrabold">{slot.id}</span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Floating Gorgeous Toast Stack */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              className={`bg-secondary/95 border backdrop-blur-md px-5 py-4 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex items-center gap-3.5 max-w-sm ${
                toast.type === 'success' 
                  ? 'border-accent/40 shadow-[0_0_20px_rgba(0,229,255,0.15)]' 
                  : toast.type === 'error'
                    ? 'border-danger/40 shadow-[0_0_20px_rgba(255,59,48,0.15)]'
                    : 'border-warning/40 shadow-[0_0_20px_rgba(255,204,0,0.15)]'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle className="h-5 w-5 text-accent animate-bounce" />
              ) : (
                <AlertCircle className={`h-5 w-5 ${toast.type === 'error' ? 'text-danger' : 'text-warning'}`} />
              )}
              <div className="flex-1">
                <h4 className={`text-xs font-black uppercase tracking-widest ${
                  toast.type === 'success' 
                    ? 'text-accent' 
                    : toast.type === 'error' 
                      ? 'text-danger' 
                      : 'text-warning'
                }`}>
                  {toast.type === 'success' ? 'Smart Reserve' : toast.type === 'error' ? 'Occupied' : 'System Alert'}
                </h4>
                <p className="text-sm text-gray-200 mt-0.5">{toast.message}</p>
              </div>
              <button 
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                className="text-gray-500 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

const CarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>
    <circle cx="7" cy="17" r="2"/>
    <path d="M9 17h6"/>
    <circle cx="17" cy="17" r="2"/>
  </svg>
);

export default Parking;

