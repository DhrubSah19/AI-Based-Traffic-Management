const mongoose = require('mongoose');

const emergencyVehicleSchema = new mongoose.Schema({
  vehicleId: { type: String, required: true, unique: true },
  type: { type: String, enum: ['Ambulance', 'Fire Brigade', 'Police'], required: true },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  destination: {
    lat: { type: Number },
    lng: { type: Number }
  },
  isActive: { type: Boolean, default: false }, // true if on emergency run
  route: { type: Array, default: [] }, // Array of coordinates
  lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('EmergencyVehicle', emergencyVehicleSchema);
