const mongoose = require('mongoose');

const trafficDataSchema = new mongoose.Schema({
  intersectionId: { type: String, required: true },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  congestionLevel: { type: Number, min: 0, max: 100, default: 0 }, // 0 = Clear, 100 = Blocked
  vehicleCount: { type: Number, default: 0 },
  averageSpeed: { type: Number, default: 0 }, // km/h
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TrafficData', trafficDataSchema);
