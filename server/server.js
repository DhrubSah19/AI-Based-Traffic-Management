const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
const { Server } = require('socket.io');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Middleware
app.use(express.json());
app.use(cors());
app.use(helmet());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api', limiter);

// MongoDB Connection
const seedDatabase = require('./seed');
mongoose.connect(process.env.MONGO_URI)
.then(async () => {
  console.log('MongoDB Connected');
  const User = require('./models/User');
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await seedDatabase();
  }

  // Dynamically initialize the dynamic pathfinding graph
  const { rebuildCityGraph } = require('./controllers/trafficController');
  await rebuildCityGraph();

  // Real-time Traffic Signal Countdown Loop
  const Signal = require('./models/Signal');
  setInterval(async () => {
    try {
      const signals = await Signal.find();
      for (let sig of signals) {
        if (sig.timer > 1) {
          sig.timer -= 1;
        } else {
          // Reset override and rotate color
          if (sig.status === 'RED') {
            sig.status = 'GREEN';
            sig.timer = 30;
            sig.manualOverride = false;
          } else if (sig.status === 'GREEN') {
            sig.status = 'YELLOW';
            sig.timer = 5;
            sig.manualOverride = false;
          } else {
            sig.status = 'RED';
            sig.timer = 30;
            sig.manualOverride = false;
          }
        }
        await sig.save();
      }
      io.emit('signalsUpdate', signals);
    } catch (err) {
      console.error('Signal countdown interval error:', err);
    }
  }, 1000);
})
.catch(err => console.error('MongoDB Connection Error:', err));


// Socket.IO Logic
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  // Simulate live traffic updates dynamically querying signals
  const simulationInterval = setInterval(async () => {
    try {
      const Signal = require('./models/Signal');
      const signals = await Signal.find();
      
      const liveIntersections = signals.map(sig => ({
        id: sig.intersectionId,
        lat: sig.location.lat,
        lng: sig.location.lng,
        congestion: Math.floor(Math.random() * 80) + 15,
        name: sig.name || sig.intersectionId
      }));

      // Simulate dashboard metrics
      const dashboardMetrics = {
        activeVehicles: 20000 + Math.floor(Math.random() * 5000),
        avgTravelTime: 20 + Math.floor(Math.random() * 15),
        activeEmergencies: Math.floor(Math.random() * 5),
        aiOptimizations: 1400 + Math.floor(Math.random() * 50)
      };

      socket.emit('trafficUpdate', liveIntersections);
      socket.emit('metricsUpdate', dashboardMetrics);

      // Mock Parking Data
      const parkingData = {
        zones: [
          { id: 'Zone A', capacity: 100, occupied: 85 + Math.floor(Math.random() * 10) },
          { id: 'Zone B', capacity: 150, occupied: 120 + Math.floor(Math.random() * 20) },
          { id: 'Zone C', capacity: 200, occupied: 90 + Math.floor(Math.random() * 30) },
        ]
      };
      socket.emit('parkingUpdate', parkingData);

      // Mock CCTV Alert Data
      if (Math.random() > 0.8) {
        socket.emit('cctvAlert', {
          cameraId: `CAM-${Math.floor(Math.random() * 100)}`,
          alert: "Illegal Parking Detected",
          timestamp: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error('Simulation update interval error:', err);
    }
  }, 3000); // Update every 3 seconds

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    clearInterval(simulationInterval);
  });
});

// Pass io to request object if needed in controllers
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/traffic', require('./routes/trafficRoutes'));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
