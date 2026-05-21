const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load Models
const User = require('./models/User');
const Signal = require('./models/Signal');
const TrafficData = require('./models/TrafficData');

dotenv.config();

const seedDatabase = async () => {
  try {
    console.log('Seeding Database...');
    
    // Clear existing data
    await User.deleteMany({});
    await Signal.deleteMany({});
    await TrafficData.deleteMany({});
    
    // 1. Seed Users
    const usersData = [
      {
        name: 'Admin Admin',
        email: 'admin@smartcity.gov',
        password: 'password123', // Will be hashed by mongoose pre-save middleware
        role: 'Admin'
      },
      {
        name: 'John Controller',
        email: 'controller@smartcity.gov',
        password: 'password123',
        role: 'Traffic Controller'
      },
      {
        name: 'Sarah Driver',
        email: 'driver@smartcity.gov',
        password: 'password123',
        role: 'Emergency Driver'
      },
      {
        name: 'Jane Public',
        email: 'public@smartcity.gov',
        password: 'password123',
        role: 'Public User'
      }
    ];

    await User.create(usersData);
    console.log('✔ Users seeded successfully');

    // 2. Seed Intersections & Signals
    const intersections = [
      { id: '1', lat: 40.7128, lng: -74.0060, name: 'Times Square' },
      { id: '2', lat: 40.7282, lng: -73.9942, name: 'Washington Square' },
      { id: '3', lat: 40.7484, lng: -73.9857, name: 'Empire State' },
      { id: '4', lat: 40.7060, lng: -73.9968, name: 'Brooklyn Bridge' }
    ];

    const signalsData = intersections.map(item => ({
      intersectionId: item.id,
      name: item.name,
      location: { lat: item.lat, lng: item.lng },
      status: 'RED',
      timer: 30,
      manualOverride: false,
      lastUpdated: new Date()
    }));

    await Signal.insertMany(signalsData);
    console.log('✔ Signals seeded successfully');

    // 3. Seed Traffic Data
    const trafficDataRecords = intersections.map(item => ({
      intersectionId: item.id,
      location: { lat: item.lat, lng: item.lng },
      congestionLevel: Math.floor(Math.random() * 50) + 20,
      vehicleCount: Math.floor(Math.random() * 100) + 50,
      averageSpeed: Math.floor(Math.random() * 30) + 15,
      timestamp: new Date()
    }));

    await TrafficData.insertMany(trafficDataRecords);
    console.log('✔ Traffic metrics seeded successfully');
    
    console.log('Database Seeding Complete!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

module.exports = seedDatabase;

if (require.main === module) {
  mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/smart-traffic')
    .then(async () => {
      await seedDatabase();
      mongoose.connection.close();
    })
    .catch(err => {
      console.error('Database connection error:', err);
      process.exit(1);
    });
}
