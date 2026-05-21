import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LiveMap from './pages/LiveMap';
import CCTV from './pages/CCTV';
import Parking from './pages/Parking';
import Signals from './pages/Signals';
import Navbar from './components/Navbar';

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useSelector((state) => state.auth);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Redirect authenticated users away from Login
const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useSelector((state) => state.auth);
  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
};

function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-primary text-gray-100 font-sans selection:bg-accent selection:text-primary">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route 
              path="/login" 
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              } 
            />
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/map" 
              element={
                <ProtectedRoute>
                  <LiveMap />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/cctv" 
              element={
                <ProtectedRoute>
                  <CCTV />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/parking" 
              element={
                <ProtectedRoute>
                  <Parking />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/signals" 
              element={
                <ProtectedRoute>
                  <Signals />
                </ProtectedRoute>
              } 
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
