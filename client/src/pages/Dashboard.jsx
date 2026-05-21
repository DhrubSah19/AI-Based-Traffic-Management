import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, AlertTriangle, Clock, Car, Sparkles, Cpu, ShieldCheck, Activity, Settings } from 'lucide-react';
import api from '../services/api';
import { socket } from '../services/socket';

const initialChartData = [
  { time: '08:00', volume: 4000, congestion: 60 },
  { time: '09:00', volume: 5500, congestion: 85 },
  { time: '10:00', volume: 4200, congestion: 55 },
  { time: '11:00', volume: 3800, congestion: 40 },
  { time: '12:00', volume: 4800, congestion: 65 },
  { time: '13:00', volume: 5100, congestion: 70 },
  { time: '14:00', volume: 4300, congestion: 50 },
];

const StatCard = ({ title, value, icon: Icon, trend, isPositive }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-secondary p-6 rounded-xl border border-gray-800 relative overflow-hidden group hover:border-accent/40 transition-colors"
  >
    <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-bl-full translate-x-4 -translate-y-4 group-hover:bg-accent/10 transition-colors" />
    <div className="flex items-center justify-between">
      <div>
        <p className="text-gray-400 text-sm font-medium">{title}</p>
        <p className="text-3xl font-bold mt-2">{value}</p>
      </div>
      <div className={`p-3 rounded-lg z-10 ${isPositive ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'}`}>
        <Icon className="h-6 w-6" />
      </div>
    </div>
    <div className="mt-4 flex items-center text-sm">
      <span className={isPositive ? 'text-success font-semibold' : 'text-danger font-semibold'}>
        {trend}
      </span>
      <span className="text-gray-500 ml-2">vs last hour</span>
    </div>
  </motion.div>
);

const Dashboard = () => {
  const [metrics, setMetrics] = useState({
    activeVehicles: 24592,
    avgTravelTime: 28,
    activeEmergencies: 3,
    aiOptimizations: 1402
  });

  const [chartData, setChartData] = useState(initialChartData);

  // AI Forecasting Playground State
  const [playground, setPlayground] = useState({
    intersection_id: 'Times Square',
    vehicle_count: 150,
    average_speed: 15,
    time_of_day: 'evening',
    weather: 'clear'
  });
  const [predicting, setPredicting] = useState(false);
  const [predictionResult, setPredictionResult] = useState(null);

  useEffect(() => {
    socket.connect();
    
    socket.on('metricsUpdate', (data) => {
      setMetrics(data);
      
      // Simulate live chart data appending
      setChartData(prev => {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        // Prevent infinite arrays, keep max 8 points
        const sliced = prev.length > 10 ? prev.slice(1) : prev;
        const lastCongestion = prev[prev.length - 1]?.congestion || 50;
        
        return [...sliced, {
          time: timeStr,
          volume: Math.round(data.activeVehicles / 5),
          congestion: Math.max(10, Math.min(100, lastCongestion + Math.floor(Math.random() * 11) - 5))
        }];
      });
    });

    return () => {
      socket.off('metricsUpdate');
      socket.disconnect();
    };
  }, []);

  const handleRunPrediction = async (e) => {
    e.preventDefault();
    setPredicting(true);
    try {
      const res = await api.get('/traffic/prediction', {
        params: {
          intersection_id: playground.intersection_id,
          vehicle_count: playground.vehicle_count,
          average_speed: playground.average_speed,
          time_of_day: playground.time_of_day,
          weather: playground.weather
        }
      });
      
      // Keep UI scan active briefly for premium visual pacing
      setTimeout(() => {
        setPredictionResult(res.data);
        setPredicting(false);

        // Inject this custom forecast result straight into Recharts trends!
        setChartData(prev => {
          const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' (Sim)';
          const sliced = prev.length > 8 ? prev.slice(1) : prev;
          return [...sliced, {
            time: nowStr,
            volume: playground.vehicle_count * 25,
            congestion: Math.round(res.data.congestion_probability)
          }];
        });
      }, 900);
    } catch (err) {
      console.error("AI Forecasting Error:", err);
      setPredicting(false);
    }
  };

  const getCongestionColor = (prob) => {
    if (prob > 75) return 'text-danger border-danger/30 bg-danger/10';
    if (prob > 40) return 'text-warning border-warning/30 bg-warning/10';
    return 'text-success border-success/30 bg-success/10';
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
            <Activity className="text-accent h-7 w-7 sm:h-8 sm:w-8 animate-pulse" /> AI Traffic Control Center
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm mt-1">Real-time smart city analytics and predictive ML modelling.</p>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          title="Active Vehicles" 
          value={metrics.activeVehicles.toLocaleString()} 
          icon={Car} 
          trend="+12.5%" 
          isPositive={false} 
        />
        <StatCard 
          title="Avg. Travel Time" 
          value={`${metrics.avgTravelTime} min`} 
          icon={Clock} 
          trend="-2.4%" 
          isPositive={true} 
        />
        <StatCard 
          title="Active Emergencies" 
          value={metrics.activeEmergencies} 
          icon={AlertTriangle} 
          trend="+1" 
          isPositive={false} 
        />
        <StatCard 
          title="AI Optimizations" 
          value={metrics.aiOptimizations.toLocaleString()} 
          icon={Users} 
          trend="+18%" 
          isPositive={true} 
        />
      </div>

      {/* NEW: AI Congestion Predictor Playground */}
      <div className="bg-secondary p-6 rounded-xl border border-gray-800 mb-8 shadow-xl relative overflow-hidden">
        {/* Glow corner background */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-accent/5 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="text-accent h-5 w-5 animate-pulse" />
          <h3 className="text-lg font-bold">Predictive AI Congestion Playground</h3>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-accent/10 border border-accent/20 text-accent font-mono ml-auto">
            Live Model Sync
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Controls Form */}
          <form onSubmit={handleRunPrediction} className="lg:col-span-7 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Intersection ID */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Intersection</label>
                <select 
                  value={playground.intersection_id}
                  onChange={(e) => setPlayground({ ...playground, intersection_id: e.target.value })}
                  className="bg-primary border border-gray-850 px-3 py-2 rounded-lg text-sm text-gray-200 outline-none focus:border-accent"
                >
                  <option value="Times Square">Times Square (Node 1)</option>
                  <option value="Washington Sq Park">Washington Square (Node 2)</option>
                  <option value="Empire State Blvd">Empire State (Node 3)</option>
                  <option value="Brooklyn Bridge Entry">Brooklyn Bridge (Node 4)</option>
                </select>
              </div>

              {/* Time of Day */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Time Period</label>
                <select 
                  value={playground.time_of_day}
                  onChange={(e) => setPlayground({ ...playground, time_of_day: e.target.value })}
                  className="bg-primary border border-gray-850 px-3 py-2 rounded-lg text-sm text-gray-200 outline-none focus:border-accent"
                >
                  <option value="morning">Morning Peak (07:00 - 10:00)</option>
                  <option value="afternoon">Afternoon Rush (12:00 - 14:00)</option>
                  <option value="evening">Evening Rush (17:00 - 20:00)</option>
                  <option value="night">Night Time (22:00 - 05:00)</option>
                </select>
              </div>

              {/* Weather Condition */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Weather Conditions</label>
                <select 
                  value={playground.weather}
                  onChange={(e) => setPlayground({ ...playground, weather: e.target.value })}
                  className="bg-primary border border-gray-850 px-3 py-2 rounded-lg text-sm text-gray-200 outline-none focus:border-accent"
                >
                  <option value="clear">☀️ Clear & Dry</option>
                  <option value="rain">🌧️ Rain / Wet Roads</option>
                  <option value="snow">❄️ Snow / Slippery Conditions</option>
                </select>
              </div>

              {/* Speed Limit Limit */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Average Speed Limit</label>
                <select 
                  value={playground.average_speed}
                  onChange={(e) => setPlayground({ ...playground, average_speed: Number(e.target.value) })}
                  className="bg-primary border border-gray-850 px-3 py-2 rounded-lg text-sm text-gray-200 outline-none focus:border-accent"
                >
                  <option value="10">Slow Heavy Flow (10 mph)</option>
                  <option value="20">Standard Flow (20 mph)</option>
                  <option value="35">Medium Corridor (35 mph)</option>
                  <option value="50">Free Express (50 mph)</option>
                </select>
              </div>
            </div>

            {/* Vehicle Count Slider */}
            <div className="flex flex-col gap-2 mt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Target Vehicle Volume (CCTV / Grid)</label>
                <span className="text-sm font-extrabold text-accent font-mono bg-accent/15 border border-accent/20 px-2.5 py-0.5 rounded">
                  {playground.vehicle_count} Cars
                </span>
              </div>
              <input 
                type="range" 
                min="10" 
                max="300" 
                value={playground.vehicle_count}
                onChange={(e) => setPlayground({ ...playground, vehicle_count: Number(e.target.value) })}
                className="w-full h-1.5 bg-primary rounded-lg appearance-none cursor-pointer accent-accent"
              />
            </div>

            <button 
              type="submit"
              disabled={predicting}
              className="bg-accent text-primary py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-accent/95 cursor-pointer disabled:opacity-40 transition-opacity mt-2 shadow-[0_4px_15px_rgba(0,229,255,0.15)]"
            >
              <Cpu className={`h-4.5 w-4.5 ${predicting ? 'animate-spin' : ''}`} />
              {predicting ? 'Executing Neural Inference...' : 'Trigger AI Forecasting'}
            </button>
          </form>

          {/* Results Display */}
          <div className="lg:col-span-5 flex flex-col justify-center bg-primary/45 rounded-xl border border-gray-850/85 p-5 relative min-h-[220px]">
            {predicting ? (
              <div className="flex flex-col items-center justify-center gap-3">
                <span className="w-9 h-9 border-3 border-accent border-t-transparent rounded-full animate-spin"></span>
                <p className="text-gray-400 text-xs font-semibold font-mono uppercase tracking-widest animate-pulse">Running Predictions...</p>
              </div>
            ) : predictionResult ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-3.5"
              >
                {/* Engine Type Tag */}
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-gray-500 font-mono">MODEL RUN TIMESTAMP: {new Date(predictionResult.timestamp).toLocaleTimeString()}</span>
                  <span className={`text-[9px] font-black tracking-wider px-2 py-0.5 rounded border uppercase ${
                    predictionResult.status === 'fallback' 
                      ? 'bg-warning/10 border-warning/20 text-warning' 
                      : 'bg-accent/15 border-accent/30 text-accent shadow-[0_0_10px_rgba(0,229,255,0.15)]'
                  }`}>
                    {predictionResult.status === 'fallback' ? 'Core Fallback' : 'FastAPI Engine'}
                  </span>
                </div>

                <div className="flex items-center gap-5">
                  {/* Circular/Text Glow Percent */}
                  <div className={`w-20 h-20 rounded-full border-2 flex flex-col items-center justify-center shadow-lg font-mono ${getCongestionColor(predictionResult.congestion_probability)}`}>
                    <span className="text-xl font-black">{predictionResult.congestion_probability}%</span>
                    <span className="text-[8px] uppercase tracking-wider opacity-80 leading-none">Congest</span>
                  </div>

                  <div className="flex-1">
                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none mb-1.5">AI Recommendation</h4>
                    <p className="text-lg font-black text-white leading-tight">{predictionResult.recommendation}</p>
                    
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] text-gray-400 font-medium">Recommended Cycle Time:</span>
                      <span className="text-xs font-black text-accent font-mono bg-accent/10 border border-accent/25 px-1.5 py-0.5 rounded">
                        {predictionResult.recommended_signal_timing}s
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-secondary/40 border border-gray-800 p-2.5 rounded-lg text-xs flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-success flex-shrink-0" />
                  <span className="text-gray-400">Timing plan synchronized. Chart series below updated.</span>
                </div>
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-4">
                <Settings className="h-8 w-8 text-gray-600 mb-2.5 animate-spin" style={{ animationDuration: '6s' }} />
                <h4 className="text-sm font-bold text-gray-300">Awaiting Simulator Input</h4>
                <p className="text-xs text-gray-500 mt-1 max-w-[240px]">Select traffic conditions on the left and run AI analytics to forecast congestion probability.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Analytical Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-secondary p-6 rounded-xl border border-gray-800 shadow-md"
        >
          <h3 className="text-lg font-semibold mb-4">Traffic Volume Trends</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00E5FF" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="time" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                  itemStyle={{ color: '#00E5FF' }}
                />
                <Area type="monotone" dataKey="volume" stroke="#00E5FF" fillOpacity={1} fill="url(#colorVolume)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-secondary p-6 rounded-xl border border-gray-800 shadow-md"
        >
          <h3 className="text-lg font-semibold mb-4">AI Congestion Prediction (%)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="time" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                  itemStyle={{ color: '#FF3B30' }}
                />
                <Line type="monotone" dataKey="congestion" stroke="#FF3B30" strokeWidth={3} dot={{ fill: '#FF3B30', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
