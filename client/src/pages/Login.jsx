import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Activity, Shield, UserPlus, Car, AlertTriangle, Key, Mail, Lock, User, Sparkles, Server } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { loginSuccess } from '../store/authSlice';

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Public User');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      if (isRegister) {
        // Register Call
        const res = await api.post('/auth/register', { name, email, password, role });
        setSuccess('Account created successfully! Auto-authenticating...');
        setTimeout(() => {
          dispatch(loginSuccess({ user: { _id: res.data._id, name: res.data.name, email: res.data.email, role: res.data.role }, token: res.data.token }));
          navigate('/dashboard');
        }, 1500);
      } else {
        // Login Call
        const res = await api.post('/auth/login', { email, password });
        dispatch(loginSuccess({ user: { _id: res.data._id, name: res.data.name, email: res.data.email, role: res.data.role }, token: res.data.token }));
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (emailStr, roleStr) => {
    setEmail(emailStr);
    setPassword('password123');
    setIsRegister(false);
    setSuccess(`Holographic credentials loaded for ${roleStr}!`);
    setTimeout(() => {
      setError('');
    }, 2000);
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 bg-cover bg-center relative overflow-hidden select-none"
      style={{ backgroundImage: "url('/smart_city_login_bg.png')" }}
    >
      {/* Background Masking and Futuristic Gradient Vignette */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#05050A]/95 via-[#0A0A16]/90 to-[#030308]/95 backdrop-blur-[2px] pointer-events-none z-0" />
      
      {/* Shifting Interactive Ambient Neon Auroras */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <motion.div 
          animate={{
            x: [0, 40, -40, 0],
            y: [0, -60, 60, 0],
            scale: [1, 1.2, 0.9, 1]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-accent/25 rounded-full blur-[140px]" 
        />
        <motion.div 
          animate={{
            x: [0, -50, 50, 0],
            y: [0, 50, -50, 0],
            scale: [1, 0.8, 1.15, 1]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-purple-600/15 rounded-full blur-[160px]" 
        />
        <div className="absolute top-10 right-10 w-[300px] h-[300px] bg-[#EC4899]/10 rounded-full blur-[130px] animate-pulse" style={{ animationDuration: '8s' }} />
      </div>

      {/* Cyber Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none z-0" />

      <motion.div 
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg bg-[#0F0F1A]/70 backdrop-blur-3xl border border-white/10 rounded-3xl shadow-[0_0_60px_rgba(0,229,255,0.15)] p-8 relative z-10 overflow-hidden"
      >
        {/* Glow corner asset */}
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-accent/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Dynamic Holographic Scanner Bar */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent animate-pulse" />

        <div className="flex flex-col items-center mb-8 relative">
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 360 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="bg-[#18182B]/90 p-4 rounded-2xl border border-accent/25 mb-4 shadow-[0_0_20px_rgba(0,229,255,0.25)] flex items-center justify-center relative group"
          >
            <div className="absolute inset-0 bg-accent/20 rounded-2xl blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <Activity className="h-9 w-9 text-accent relative z-10 animate-pulse" />
          </motion.div>
          
          <h2 className="text-3xl font-black tracking-tight text-center flex flex-col gap-1">
            <span className="bg-gradient-to-r from-accent via-purple-400 to-[#EC4899] bg-clip-text text-transparent uppercase font-mono text-sm tracking-[0.25em]">
              Smart City Command
            </span>
            <span className="text-white text-2xl font-bold font-sans mt-0.5">
              {isRegister ? 'Register Identity' : 'Secure Authorization'}
            </span>
          </h2>
          <p className="text-gray-400 text-[10px] font-semibold font-mono tracking-widest uppercase mt-2 px-3 py-1 bg-white/5 rounded-full border border-white/5 flex items-center gap-1.5">
            <Server className="h-3 w-3 text-accent" /> Grid Node Control Console
          </p>
        </div>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3.5 rounded-xl mb-5 text-center font-semibold flex items-center gap-2 justify-center shadow-inner"
            >
              <AlertTriangle className="h-4 w-4 flex-shrink-0 animate-bounce text-red-400" />
              <span>{error}</span>
            </motion.div>
          )}
          {success && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-green-500/15 border border-green-500/30 text-green-400 text-xs p-3.5 rounded-xl mb-5 text-center font-bold flex items-center gap-2 justify-center shadow-[0_0_15px_rgba(34,197,94,0.15)]"
            >
              <Sparkles className="h-4 w-4 flex-shrink-0 animate-spin text-green-400" />
              <span>{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="space-y-4 relative">
          <AnimatePresence>
            {isRegister && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col gap-1.5 overflow-hidden"
              >
                <label className="text-[10px] font-bold text-accent uppercase tracking-widest font-mono">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-3.5 h-4 w-4 text-gray-500 transition-colors" />
                  <input 
                    type="text" 
                    required
                    className="w-full bg-[#121222]/60 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all duration-300 shadow-inner placeholder-gray-600"
                    placeholder="Jane Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-accent uppercase tracking-widest font-mono">Telemetry Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 h-4 w-4 text-gray-500 transition-colors" />
              <input 
                type="email" 
                required
                className="w-full bg-[#121222]/60 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all duration-300 shadow-inner placeholder-gray-600"
                placeholder="controller@smartcity.gov"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-accent uppercase tracking-widest font-mono">Cryptographic Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 h-4 w-4 text-gray-500 transition-colors" />
              <input 
                type="password" 
                required
                className="w-full bg-[#121222]/60 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all duration-300 shadow-inner placeholder-gray-600"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <AnimatePresence>
            {isRegister && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col gap-1.5 overflow-hidden"
              >
                <label className="text-[10px] font-bold text-accent uppercase tracking-widest font-mono">System Role Delegation</label>
                <select
                  className="w-full bg-[#121222]/90 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 cursor-pointer transition-all shadow-inner font-semibold"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="Public User">🚨 Public User (Diagnostics Only)</option>
                  <option value="Emergency Driver">🚑 Emergency Driver (Dispatcher)</option>
                  <option value="Traffic Controller">🚦 Traffic Controller (Preemption)</option>
                  <option value="Admin">🛠️ Admin (Full Console Access)</option>
                </select>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button 
            type="submit" 
            disabled={isLoading}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="w-full bg-gradient-to-r from-accent via-indigo-500 to-purple-600 text-[#05050A] font-black rounded-xl py-3.5 hover:shadow-[0_0_30px_rgba(0,229,255,0.45)] disabled:opacity-50 transition-all flex items-center justify-center gap-2 mt-6 cursor-pointer shadow-lg tracking-wider font-mono text-xs uppercase"
          >
            {isLoading ? (
              <span className="w-5 h-5 border-2 border-[#05050A] border-t-transparent rounded-full animate-spin"></span>
            ) : isRegister ? (
              <>
                <UserPlus className="h-4.5 w-4.5" />
                Initialize Registration
              </>
            ) : (
              <>
                <Shield className="h-4.5 w-4.5" />
                Authenticate Identity
              </>
            )}
          </motion.button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
              setSuccess('');
            }}
            className="text-xs text-accent/80 font-bold hover:text-accent font-mono hover:underline bg-transparent border-none cursor-pointer transition-colors"
          >
            {isRegister ? 'Already have validated credentials? Sign In' : "Establish new network identity? Register Here"}
          </button>
        </div>

        {/* Quick Seeded logins for ease of use in placements/evaluation */}
        <div className="mt-8 pt-6 border-t border-white/5 relative">
          <p className="text-center text-[10px] text-gray-500 font-mono tracking-widest uppercase mb-4 flex items-center justify-center gap-2 bg-[#121222]/40 py-1.5 rounded-lg border border-white/5">
            <Key className="h-3.5 w-3.5 text-accent animate-pulse" /> Sandbox Telemetry Commander Bypass
          </p>
          <div className="grid grid-cols-2 gap-3">
            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleQuickLogin('controller@smartcity.gov', 'Traffic Controller')}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-accent/20 bg-[#121222]/50 hover:bg-accent/10 hover:border-accent/40 transition-all text-left cursor-pointer shadow-sm relative group"
            >
              <Shield className="h-4.5 w-4.5 text-accent mb-1 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] text-white font-extrabold font-mono uppercase tracking-wider">Controller Key</span>
              <span className="text-[8px] text-accent/60 font-mono mt-0.5 font-bold uppercase tracking-widest">Preemption Mode</span>
            </motion.button>
            
            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleQuickLogin('driver@smartcity.gov', 'Emergency Driver')}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-yellow-500/20 bg-[#121222]/50 hover:bg-yellow-500/10 hover:border-yellow-500/40 transition-all text-left cursor-pointer shadow-sm relative group"
            >
              <AlertTriangle className="h-4.5 w-4.5 text-yellow-400 mb-1 animate-pulse" />
              <span className="text-[10px] text-white font-extrabold font-mono uppercase tracking-wider">Ambulance Key</span>
              <span className="text-[8px] text-yellow-400/60 font-mono mt-0.5 font-bold uppercase tracking-widest">Routing Mode</span>
            </motion.button>

            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleQuickLogin('admin@smartcity.gov', 'Admin')}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-red-500/20 bg-[#121222]/50 hover:bg-red-500/10 hover:border-red-500/40 transition-all text-left cursor-pointer shadow-sm relative group"
            >
              <Shield className="h-4.5 w-4.5 text-red-500 mb-1 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] text-white font-extrabold font-mono uppercase tracking-wider">Admin Key</span>
              <span className="text-[8px] text-red-500/60 font-mono mt-0.5 font-bold uppercase tracking-widest">Full Command</span>
            </motion.button>

            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleQuickLogin('public@smartcity.gov', 'Public User')}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-green-500/20 bg-[#121222]/50 hover:bg-green-500/10 hover:border-green-500/40 transition-all text-left cursor-pointer shadow-sm relative group"
            >
              <Car className="h-4.5 w-4.5 text-green-400 mb-1 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] text-white font-extrabold font-mono uppercase tracking-wider">Public View</span>
              <span className="text-[8px] text-green-400/60 font-mono mt-0.5 font-bold uppercase tracking-widest">Diagnostics</span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;


