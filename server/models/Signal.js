const mongoose = require('mongoose');

const signalSchema = new mongoose.Schema({
  intersectionId: { type: String, required: true, unique: true },
  name: { type: String }, // User-friendly name of the intersection, e.g. "Times Square" or "London Eye"
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  status: { 
    type: String, 
    enum: ['RED', 'GREEN', 'YELLOW'], 
    default: 'RED' 
  },
  timer: { type: Number, default: 30 }, // seconds remaining for current status
  manualOverride: { type: Boolean, default: false },
  lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Signal', signalSchema);
