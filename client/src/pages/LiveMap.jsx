import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { MapContainer, TileLayer, CircleMarker, Popup, Marker, Polyline, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { socket } from '../services/socket';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertOctagon, Navigation, MapPin, ShieldCheck, Info, CheckCircle, Search, Plus, Globe, X, Eye, Target } from 'lucide-react';

// Custom Map Vehicle Marker Icon with glowing pulse
const createEmergencyIcon = (type) => {
  const emoji = type === 'Ambulance' ? '🚑' : type === 'Fire Brigade' ? '🚒' : '🚓';
  return L.divIcon({
    html: `<div class="relative flex items-center justify-center">
             <div class="absolute w-8 h-8 bg-danger rounded-full animate-ping opacity-75"></div>
             <div class="absolute w-10 h-10 border-2 border-danger rounded-full animate-pulse opacity-40"></div>
             <div class="relative bg-secondary border-2 border-accent w-9 h-9 rounded-full flex items-center justify-center text-lg shadow-[0_0_15px_rgba(0,229,255,0.6)]">
               ${emoji}
             </div>
           </div>`,
    className: 'custom-emergency-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
};

// Subcomponent to dynamically pan map when search is triggered
const ChangeMapView = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 14, { animate: true, duration: 1.5 });
    }
  }, [center, zoom, map]);
  return null;
};

// Subcomponent to capture map click events in placement mode
const MapClickHandler = ({ onMapClick, active }) => {
  useMapEvents({
    click(e) {
      if (active) {
        onMapClick(e.latlng);
      }
    },
  });
  return null;
};

const LiveMap = () => {
  const { user } = useSelector((state) => state.auth);
  
  const [intersections, setIntersections] = useState([]);
  const [signals, setSignals] = useState([]);
  
  // Dispatch state variables
  const [startNode, setStartNode] = useState('');
  const [endNode, setEndNode] = useState('');
  const [vehicleType, setVehicleType] = useState('Ambulance');
  const [isDispatching, setIsDispatching] = useState(false);

  // Active Emergency Corridor State
  const [activeRoute, setActiveRoute] = useState(null); // Array of node IDs
  const [routeCoordinates, setRouteCoordinates] = useState([]); // List of {lat, lng}
  const [vehicleLocation, setVehicleLocation] = useState(null); // {lat, lng}
  const [dispatchAlert, setDispatchAlert] = useState('');

  // Global Location Search and Geocoding states
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [mapCenter, setMapCenter] = useState([40.7282, -73.9942]); // Defaults to Manhattan
  const [mapZoom, setMapZoom] = useState(13.5);

  // Custom Signal Placement Mode states
  const [isPlacementActive, setIsPlacementActive] = useState(false);
  const [clickedLatLng, setClickedLatLng] = useState(null);
  const [newSignalName, setNewSignalName] = useState('');
  const [isSubmittingSignal, setIsSubmittingSignal] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  
  const isAuthorized = user?.role === 'Admin' || user?.role === 'Traffic Controller' || user?.role === 'Emergency Driver';

  // Load Initial Signals and intersections dynamically from DB
  const fetchInitialData = async () => {
    try {
      const res = await api.get('/traffic/signals');
      setSignals(res.data);
      
      const loadedIntersections = res.data.map(sig => ({
        id: sig.intersectionId,
        lat: sig.location.lat,
        lng: sig.location.lng,
        congestion: 20, // default until live socket ticks
        name: sig.name || `Signal ${sig.intersectionId}`
      }));
      setIntersections(loadedIntersections);

      // Default the dispatch start and end selections dynamically to seeded signals
      if (loadedIntersections.length >= 2) {
        setStartNode(loadedIntersections[0].id);
        setEndNode(loadedIntersections[1].id);
      }
    } catch (err) {
      console.error('Failed to load initial signal database:', err);
    }
  };

  useEffect(() => {
    fetchInitialData();

    // Setup socket listeners for real-time updates
    socket.connect();
    
    socket.on('trafficUpdate', (data) => {
      // Map received live congestions onto current intersections
      setIntersections(prev => {
        return data.map(item => {
          const match = prev.find(p => p.id === String(item.id));
          return {
            id: String(item.id),
            lat: item.lat,
            lng: item.lng,
            congestion: item.congestion,
            name: item.name || match?.name || `Signal ${item.id}`
          };
        });
      });
    });

    socket.on('signalsUpdate', (updatedSignals) => {
      setSignals(updatedSignals);
      
      // Update names or newly added signals immediately in local state list
      setIntersections(prev => {
        const existingIds = new Set(prev.map(p => p.id));
        const newNodes = updatedSignals
          .filter(sig => !existingIds.has(String(sig.intersectionId)))
          .map(sig => ({
            id: String(sig.intersectionId),
            lat: sig.location.lat,
            lng: sig.location.lng,
            congestion: 25,
            name: sig.name || `Signal ${sig.intersectionId}`
          }));
        
        return [...prev, ...newNodes];
      });
    });

    // Dijkstra route preemption corridors active
    socket.on('emergencyRoute', (data) => {
      setActiveRoute(data.routeIds);
      setRouteCoordinates(data.routeNodes);
      setVehicleLocation(data.routeNodes[0]);
      setDispatchAlert(data.message);
      setIsDispatching(true);
    });

    // Simulated GPS progressions
    socket.on('vehicleLocationUpdate', (data) => {
      setVehicleLocation({ lat: data.lat, lng: data.lng });
      if (data.arrived) {
        setDispatchAlert('Emergency vehicle arrived! Releasing green corridor preemption.');
        setTimeout(() => {
          setDispatchAlert('');
        }, 3000);
      }
    });

    socket.on('emergencyRouteEnded', () => {
      setActiveRoute(null);
      setRouteCoordinates([]);
      setVehicleLocation(null);
      setIsDispatching(false);
    });

    return () => {
      socket.off('trafficUpdate');
      socket.off('signalsUpdate');
      socket.off('emergencyRoute');
      socket.off('vehicleLocationUpdate');
      socket.off('emergencyRouteEnded');
    };
  }, []);

  // Update dynamic dropdown node selections safely if intersections list updates
  useEffect(() => {
    if (intersections.length > 0) {
      if (!startNode || !intersections.some(i => i.id === startNode)) {
        setStartNode(intersections[0].id);
      }
      if (!endNode || !intersections.some(i => i.id === endNode) || endNode === startNode) {
        setEndNode(intersections[1]?.id || intersections[0].id);
      }
    }
  }, [intersections]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0];
        const parsedLat = parseFloat(lat);
        const parsedLng = parseFloat(lon);
        
        setMapCenter([parsedLat, parsedLng]);
        setMapZoom(14.5);
        
        const shortName = display_name.split(',')[0];
        setDispatchAlert(`Mapping priority signals and congestion for ${shortName}...`);
        
        try {
          const seedRes = await api.post('/traffic/seed-city', {
            cityName: display_name,
            lat: parsedLat,
            lng: parsedLng
          });
          
          if (seedRes.data.seeded) {
            setDispatchAlert(`✔ Smart Traffic Grid successfully initialized for ${shortName}!`);
            fetchInitialData();
          } else {
            setDispatchAlert(`Focused City Grid: ${shortName}`);
          }
        } catch (seedErr) {
          console.error("Failed to seed traffic data on search:", seedErr);
          setDispatchAlert(`Focused City Grid: ${shortName}`);
        }
        
        setTimeout(() => setDispatchAlert(''), 4500);
      } else {
        setDispatchAlert('Location query not found. Try a city or landmark!');
        setTimeout(() => setDispatchAlert(''), 3000);
      }
    } catch (err) {
      console.error('Nominatim Geocoding Failed:', err);
      setDispatchAlert('Geocoding service unavailable.');
      setTimeout(() => setDispatchAlert(''), 3000);
    } finally {
      setIsSearching(false);
    }
  };

  const handleMapClick = (latlng) => {
    setClickedLatLng(latlng);
  };

  const handleRegisterSignal = async (e) => {
    e.preventDefault();
    if (!newSignalName.trim() || !clickedLatLng) return;

    setIsSubmittingSignal(true);
    try {
      const res = await api.post('/traffic/signals', {
        name: newSignalName.trim(),
        lat: clickedLatLng.lat,
        lng: clickedLatLng.lng
      });
      
      if (res.data.success) {
        setClickedLatLng(null);
        setNewSignalName('');
        setIsPlacementActive(false);
        setDispatchAlert(`✔ Registered Dynamic Smart Signal: "${res.data.signal.name}"`);
        setTimeout(() => setDispatchAlert(''), 4000);
        // Refresh local data to sync edge maps and positions
        fetchInitialData();
      }
    } catch (err) {
      console.error('Failed to save signal:', err);
      setDispatchAlert(`Error: ${err.response?.data?.message || 'Failed to save intersection.'}`);
      setTimeout(() => setDispatchAlert(''), 3000);
    } finally {
      setIsSubmittingSignal(false);
    }
  };

  const handleDispatch = async (e) => {
    e.preventDefault();
    if (!isAuthorized) return;
    if (startNode === endNode) {
      setDispatchAlert('Pathfinding requires distinct Start and Destination nodes.');
      return;
    }

    try {
      setDispatchAlert('Computing dynamic green corridor routing...');
      await api.post('/traffic/emergency-route', {
        startId: startNode,
        endId: endNode,
        vehicleId: `EMG-${Math.floor(Math.random() * 900) + 100}`
      });
    } catch (err) {
      setDispatchAlert(`Preemption Failure: ${err.response?.data?.message || err.message}`);
      setTimeout(() => setDispatchAlert(''), 4000);
    }
  };

  const getCongestionColor = (level) => {
    if (level > 75) return '#FF3B30'; // Red
    if (level > 40) return '#FFCC00'; // Yellow
    return '#34C759'; // Green
  };

  const getSignalColor = (nodeId) => {
    const sig = signals.find(s => String(s.intersectionId) === String(nodeId));
    if (!sig) return '#6B7280'; // Gray
    if (sig.status === 'RED') return '#FF3B30';
    if (sig.status === 'YELLOW') return '#FFCC00';
    return '#34C759';
  };

  return (
    <div className="h-[calc(100vh-64px)] w-full relative flex overflow-hidden">
      {/* Visual Emergency Warning Strobe Bar */}
      {isDispatching && (
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-red-600 via-blue-600 to-red-600 z-[999] animate-pulse"></div>
      )}

      {/* Mobile Control Panel Toggle Drawer Button */}
      <button
        type="button"
        onClick={() => setShowMobileSidebar(!showMobileSidebar)}
        className={`md:hidden absolute top-4 z-[450] bg-[#0F0F1A]/95 border border-white/10 text-accent p-3.5 rounded-xl shadow-2xl flex items-center justify-center cursor-pointer hover:bg-[#18182B] transition-all duration-300 ${
          showMobileSidebar ? 'left-[340px] rotate-180' : 'left-4'
        }`}
      >
        {showMobileSidebar ? <X className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>

      {/* Floating Global Location Search Bar Component */}
      <div className="absolute top-4 right-4 z-[400] w-[calc(100vw-88px)] md:w-96">
        <form onSubmit={handleSearch} className="flex gap-2 bg-[#0F0F1A]/85 backdrop-blur-md border border-white/10 rounded-xl p-2 shadow-2xl">
          <div className="relative flex-1">
            <Globe className="absolute left-3 top-2.5 h-4 w-4 text-accent/60" />
            <input 
              type="text" 
              placeholder="Search global country/city/landmark..."
              className="w-full bg-[#121222]/80 border border-white/5 rounded-lg pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-accent transition-colors placeholder-gray-500 font-medium"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="px-3 bg-accent hover:bg-accent/80 text-primary font-black rounded-lg text-xs flex items-center justify-center gap-1 cursor-pointer transition-colors shadow-lg shadow-accent/20"
          >
            {isSearching ? '...' : <Search className="h-4 w-4" />}
          </button>
        </form>
      </div>

      {/* Dynamic Custom Intersection Placement Panel */}
      <div className="absolute bottom-4 right-4 z-[400]">
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setIsPlacementActive(!isPlacementActive);
            setClickedLatLng(null);
          }}
          className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-2xl border font-mono font-black text-xs cursor-pointer transition-all ${
            isPlacementActive 
              ? 'bg-danger border-danger text-white animate-pulse' 
              : 'bg-secondary border-accent/30 text-accent hover:border-accent shadow-[0_0_15px_rgba(0,229,255,0.15)]'
          }`}
        >
          {isPlacementActive ? (
            <>
              <X className="h-4.5 w-4.5" /> CANCEL PLACEMENT
            </>
          ) : (
            <>
              <Plus className="h-4.5 w-4.5" /> DYNAMIC SIGNAL PLACEMENT
            </>
          )}
        </motion.button>
      </div>

      {/* Floating Glassmorphic Intersection Creation Modal */}
      <AnimatePresence>
        {clickedLatLng && (
          <div className="absolute inset-0 bg-[#05050A]/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.93, y: 25, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.93, y: 25, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-[#0F0F1A]/95 border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-[0_0_40px_rgba(0,229,255,0.25)] relative"
            >
              <button 
                onClick={() => setClickedLatLng(null)}
                className="absolute top-4 right-4 text-gray-400 hover:text-white bg-transparent border-none cursor-pointer transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-base font-black text-white mb-2 flex items-center gap-2">
                <Globe className="h-5 w-5 text-accent animate-spin" style={{ animationDuration: '8s' }} /> Initializing Signal
              </h3>
              <p className="text-xs text-gray-400 mb-4 font-mono leading-relaxed bg-[#121222]/80 p-3 rounded-lg border border-white/5">
                Target Coordinates:<br/>
                Lat: <span className="text-accent font-bold">{clickedLatLng.lat.toFixed(5)}</span><br/>
                Lng: <span className="text-accent font-bold">{clickedLatLng.lng.toFixed(5)}</span>
              </p>

              <form onSubmit={handleRegisterSignal} className="space-y-4">
                <div>
                  <label className="block text-[10px] text-accent font-bold uppercase mb-1 tracking-widest font-mono">Intersection Name</label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. London Eye / Champs-Élysées"
                    className="w-full bg-[#121222] border border-white/10 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent transition-colors"
                    value={newSignalName}
                    onChange={(e) => setNewSignalName(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingSignal}
                  className="w-full py-2.5 bg-accent text-primary font-black rounded-lg text-xs hover:bg-accent/90 disabled:opacity-50 transition-colors shadow-lg cursor-pointer font-mono"
                >
                  {isSubmittingSignal ? 'Configuring System Node...' : 'INITIALIZE SMART NODE'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sidebar Overlay Panels */}
      <div className={`absolute top-4 z-[400] w-80 flex flex-col gap-4 max-h-[calc(100vh-120px)] overflow-y-auto pr-1 transition-all duration-300 ${
        showMobileSidebar ? 'left-4' : '-left-[340px] md:left-4'
      }`}>
        
        {/* Active Emergency Dispatch Alerts */}
        <AnimatePresence>
          {dispatchAlert && (
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="bg-danger/90 backdrop-blur-md border border-danger/40 p-4 rounded-xl shadow-2xl flex items-start gap-3 text-white"
            >
              <AlertOctagon className="h-5 w-5 text-white flex-shrink-0 animate-bounce mt-0.5" />
              <div>
                <h4 className="font-bold text-sm tracking-tight">SYSTEM MESSAGE</h4>
                <p className="text-xs text-white/95 mt-1 font-medium">{dispatchAlert}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 1. Live Controller Status Panel */}
        <div className="bg-[#0F0F1A]/85 backdrop-blur-md border border-white/10 p-4 rounded-xl shadow-2xl">
          <h2 className="text-base font-black mb-3 flex items-center gap-2 text-white">
            <Info className="h-5 w-5 text-accent animate-pulse" /> Live Telemetry Monitor
          </h2>
          
          <div className="space-y-2 font-mono">
            <div className="bg-[#121222]/80 p-2.5 rounded-lg border border-white/5 flex justify-between items-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase">Grid System Intersections</span>
              <span className="text-xs font-bold text-accent">
                {intersections.length}
              </span>
            </div>
            
            <div className="bg-[#121222]/80 p-2.5 rounded-lg border border-white/5 flex justify-between items-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase">Critical Hotspots</span>
              <span className="text-xs font-bold text-danger">
                {intersections.filter(i => i.congestion > 75).length}
              </span>
            </div>
            
            <div className="bg-[#121222]/80 p-2.5 rounded-lg border border-white/5 flex justify-between items-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase">Preemption Status</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                isDispatching ? 'bg-success/20 text-success border border-success/30 animate-pulse' : 'bg-gray-800 text-gray-500'
              }`}>
                {isDispatching ? 'ACTIVE RUN' : 'STANDBY'}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Dispatch Dispatcher Form */}
        <div className="bg-[#0F0F1A]/85 backdrop-blur-md border border-white/10 p-4 rounded-xl shadow-2xl">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-2 font-mono">
              <Navigation className="h-4 w-4 text-accent" /> Green Corridor Preemption
            </h3>
            {isAuthorized ? (
              <span className="text-[9px] text-success bg-success/15 border border-success/30 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-bold uppercase tracking-wider font-mono">
                <ShieldCheck className="h-3 w-3" /> Auth
              </span>
            ) : (
              <span className="text-[9px] text-yellow-500 bg-yellow-500/15 border border-yellow-500/30 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider font-mono">
                Guest
              </span>
            )}
          </div>

          {!isAuthorized ? (
            <p className="text-[11px] text-gray-500 text-center py-3 italic bg-[#121222]/50 rounded-lg border border-white/5">
              Public account. Traffic Controller or Emergency Driver bypass required on login to emit Dijkstra preemption.
            </p>
          ) : intersections.length < 2 ? (
            <p className="text-[11px] text-gray-500 text-center py-3 italic bg-[#121222]/50 rounded-lg border border-white/5">
              Insufficient signals in system database. Use Placement Mode to initialize nodes.
            </p>
          ) : (
            <form onSubmit={handleDispatch} className="space-y-3">
              <div>
                <label className="block text-[9px] text-accent font-bold uppercase mb-1 tracking-widest font-mono">Start Node</label>
                <select 
                  className="w-full bg-[#121222] border border-white/10 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent font-semibold"
                  value={startNode}
                  onChange={(e) => setStartNode(e.target.value)}
                >
                  {intersections.map(node => (
                    <option key={node.id} value={node.id}>
                      {node.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] text-accent font-bold uppercase mb-1 tracking-widest font-mono">Destination Node</label>
                <select 
                  className="w-full bg-[#121222] border border-white/10 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent font-semibold"
                  value={endNode}
                  onChange={(e) => setEndNode(e.target.value)}
                >
                  {intersections.map(node => (
                    <option key={node.id} value={node.id}>
                      {node.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] text-accent font-bold uppercase mb-1 tracking-widest font-mono">Emergency Class</label>
                <div className="grid grid-cols-3 gap-1">
                  {['Ambulance', 'Fire Brigade', 'Police'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVehicleType(v)}
                      className={`py-2 rounded text-[9px] font-mono font-black uppercase border transition-all ${
                        vehicleType === v 
                          ? 'bg-accent/20 border-accent text-accent shadow-[0_0_10px_rgba(0,229,255,0.15)]' 
                          : 'bg-[#121222] border-white/5 text-gray-400 hover:bg-[#18182B]'
                      }`}
                    >
                      {v === 'Ambulance' ? '🚑 Amb' : v === 'Fire Brigade' ? '🚒 Fire' : '🚓 Police'}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isDispatching}
                className="w-full py-3 bg-accent hover:bg-accent/90 text-primary font-black rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-accent/20 font-mono tracking-wider"
              >
                🚨 GENERATE GREEN CORRIDOR
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Main Map Container */}
      <MapContainer 
        center={mapCenter} 
        zoom={mapZoom} 
        style={{ height: '100%', width: '100%', outline: 'none' }}
        zoomControl={false}
      >
        {/* Dynamic panning map watcher component */}
        <ChangeMapView center={mapCenter} zoom={mapZoom} />

        {/* Map Click Placement Watcher */}
        <MapClickHandler onMapClick={handleMapClick} active={isPlacementActive} />

        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        
        {/* Draw Neon Glowing Cyan Emergency Corridor Polyline */}
        {routeCoordinates.length > 0 && (
          <>
            {/* Layer 1: Semi-transparent thick neon glow background */}
            <Polyline
              positions={routeCoordinates}
              pathOptions={{
                color: '#00E5FF',
                weight: 12,
                opacity: 0.25,
                lineCap: 'round',
                lineJoin: 'round'
              }}
            />
            {/* Layer 2: Core solid bright neon polyline */}
            <Polyline
              positions={routeCoordinates}
              pathOptions={{
                color: '#00E5FF',
                weight: 4,
                opacity: 0.9,
                lineCap: 'round',
                lineJoin: 'round',
                dashArray: '8, 8'
              }}
            />
          </>
        )}

        {/* Render Intersections as Circles indicating congestion + mini signals */}
        {intersections.map(intersection => (
          <React.Fragment key={intersection.id}>
            {/* Congestion halo */}
            <CircleMarker
              center={[intersection.lat, intersection.lng]}
              radius={intersection.congestion > 75 ? 24 : 16}
              pathOptions={{
                color: getCongestionColor(intersection.congestion),
                fillColor: getCongestionColor(intersection.congestion),
                fillOpacity: 0.12,
                weight: 1.5,
                dashArray: '3, 3'
              }}
            />

            {/* Traffic Signal light node */}
            <CircleMarker
              center={[intersection.lat, intersection.lng]}
              radius={8}
              pathOptions={{
                color: '#FFFFFF',
                fillColor: getSignalColor(intersection.id),
                fillOpacity: 0.95,
                weight: 2
              }}
            >
              <Popup className="bg-secondary text-white border-none rounded-lg">
                <div className="p-2 min-w-40 text-white font-mono">
                  <h3 className="font-bold text-sm mb-0.5 border-b border-gray-800 pb-1 text-accent">
                    {intersection.name}
                  </h3>
                  <div className="mt-2 space-y-1 text-[10px]">
                    <p className="flex justify-between">
                      <span className="text-gray-400">Congestion:</span> 
                      <span className="font-bold font-mono" style={{ color: getCongestionColor(intersection.congestion) }}>
                        {intersection.congestion}%
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-gray-400">Signal Aspect:</span>
                      <span className="font-bold font-mono" style={{ color: getSignalColor(intersection.id) }}>
                        {signals.find(s => String(s.intersectionId) === String(intersection.id))?.status || 'RED'}
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-gray-400">ID Key:</span>
                      <span className="text-gray-500 font-mono select-all">
                        {intersection.id}
                      </span>
                    </p>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          </React.Fragment>
        ))}

        {/* Dynamic visual indicator marker of placing clicks */}
        {isPlacementActive && clickedLatLng && (
          <Marker 
            position={[clickedLatLng.lat, clickedLatLng.lng]}
            icon={L.divIcon({
              html: `<div class="relative flex items-center justify-center">
                       <div class="absolute w-8 h-8 bg-accent rounded-full animate-ping opacity-75"></div>
                       <div class="relative bg-primary border-2 border-accent w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-[0_0_10px_rgba(0,229,255,0.8)] text-accent font-bold">
                         ➕
                       </div>
                     </div>`,
              className: 'placement-indicator-icon',
              iconSize: [30, 30],
              iconAnchor: [15, 15]
            })}
          />
        )}

        {/* Animate Emergency Vehicle along GPS coordinates */}
        {vehicleLocation && (
          <Marker 
            position={[vehicleLocation.lat, vehicleLocation.lng]}
            icon={createEmergencyIcon(vehicleType)}
          >
            <Popup>
              <div className="p-1 text-center font-mono">
                <strong>{vehicleType} Dispatch</strong><br/>
                <span className="text-[10px] text-danger font-semibold uppercase">Priority Preemption Active</span>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

export default LiveMap;

