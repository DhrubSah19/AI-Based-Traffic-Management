import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Activity, Map as MapIcon, LogOut, ShieldAlert, Cpu, Video, ParkingCircle, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { logout } from '../store/authSlice';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isOpen, setIsOpen] = useState(false);
  
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  
  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    setIsOpen(false);
    dispatch(logout());
    navigate('/login');
  };

  const navLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: null },
    { path: '/map', label: 'Live Map', icon: MapIcon },
    { path: '/cctv', label: 'CCTV AI', icon: Video },
    { path: '/signals', label: 'Signals', icon: Cpu },
    { path: '/parking', label: 'Smart Parking', icon: ParkingCircle }
  ];

  if (!isAuthenticated) {
    return null; // Don't show Navbar when logged out
  }
  
  return (
    <nav className="bg-secondary border-b border-gray-800 text-white shadow-md relative z-[500]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <Activity className="text-accent h-6 w-6 animate-pulse" />
            <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-accent to-blue-400 bg-clip-text text-transparent">
              SmartTraffic AI
            </span>
          </div>

          {/* Desktop Links (md and up) */}
          <div className="hidden md:flex items-center space-x-2">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link 
                  key={link.path}
                  to={link.path} 
                  className={`flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                    isActive(link.path) 
                      ? 'bg-gray-800 text-accent font-semibold' 
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  {Icon && <Icon className="h-4 w-4" />} {link.label}
                </Link>
              );
            })}
          </div>

          {/* User profile actions (Desktop) */}
          <div className="hidden md:flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-white font-medium">{user?.name || 'Operator'}</p>
              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold mt-0.5 border ${
                user?.role === 'Admin' ? 'bg-danger/10 border-danger text-danger' :
                user?.role === 'Traffic Controller' ? 'bg-accent/10 border-accent text-accent' :
                user?.role === 'Emergency Driver' ? 'bg-warning/10 border-warning text-warning' :
                'bg-success/10 border-success text-success'
              }`}>
                {user?.role || 'Guest'}
              </span>
            </div>
            
            <button 
              onClick={handleLogout}
              className="flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium text-danger hover:bg-red-900/30 transition-all cursor-pointer border-none bg-transparent"
            >
              <LogOut className="h-4 w-4" /> 
              <span className="hidden lg:inline">Logout</span>
            </button>
          </div>

          {/* Mobile menu button toggle */}
          <div className="flex md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-accent hover:bg-gray-800 focus:outline-none transition-colors border-none bg-transparent cursor-pointer"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu, show/hide based on menu state. */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="md:hidden bg-[#0F0F1A]/95 border-b border-gray-800 overflow-hidden"
          >
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-3 rounded-xl text-base font-semibold transition-all ${
                      isActive(link.path)
                        ? 'bg-accent/15 text-accent border border-accent/20'
                        : 'text-gray-300 hover:bg-gray-850 hover:text-white border border-transparent'
                    }`}
                  >
                    {Icon && <Icon className="h-5 w-5" />} {link.label}
                  </Link>
                );
              })}
            </div>
            
            <div className="pt-4 pb-4 border-t border-gray-800 px-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">{user?.name || 'Operator'}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{user?.email || 'operator@smartcity.gov'}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                  user?.role === 'Admin' ? 'bg-danger/10 border-danger text-danger' :
                  user?.role === 'Traffic Controller' ? 'bg-accent/10 border-accent text-accent' :
                  user?.role === 'Emergency Driver' ? 'bg-warning/10 border-warning text-warning' :
                  'bg-success/10 border-success text-success'
                }`}>
                  {user?.role || 'Guest'}
                </span>
              </div>
              
              <div className="mt-4">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-danger bg-red-950/20 hover:bg-red-950/40 border border-danger/20 transition-all cursor-pointer"
                >
                  <LogOut className="h-4.5 w-4.5" /> Logout Session
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
