const TrafficData = require('../models/TrafficData');
const Signal = require('../models/Signal');
const EmergencyVehicle = require('../models/EmergencyVehicle');
const { Graph } = require('../services/routingService');
const axios = require('axios');

// Initialize map graph
const cityGraph = new Graph();

// Helper to build the network graph dynamically from database signals
const rebuildCityGraph = async () => {
  try {
    const Signal = require('../models/Signal');
    const signals = await Signal.find();
    
    // Clear and re-initialize graph
    cityGraph.nodes.clear();
    
    // 1. Add all nodes from database
    signals.forEach(sig => {
      // Add node (support both string and numeric IDs)
      cityGraph.addNode(sig.intersectionId, sig.location.lat, sig.location.lng);
    });

    // Helper: Haversine distance in km
    const getDistance = (lat1, lon1, lat2, lon2) => {
      const R = 6371; // Radius of the earth in km
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      return R * c; // Distance in km
    };

    // 2. Build edges dynamically (connect each node to its 2 nearest neighbors)
    const nodeArray = Array.from(cityGraph.nodes.entries());
    for (let i = 0; i < nodeArray.length; i++) {
      const [id1, node1] = nodeArray[i];
      
      // Find distances to all other nodes
      const distances = [];
      for (let j = 0; j < nodeArray.length; j++) {
        if (i === j) continue;
        const [id2, node2] = nodeArray[j];
        const dist = getDistance(node1.lat, node1.lng, node2.lat, node2.lng);
        distances.push({ id: id2, dist });
      }

      // Sort by distance and connect to the 2 nearest neighbors
      distances.sort((a, b) => a.dist - b.dist);
      const nearest = distances.slice(0, 2);
      nearest.forEach(neighbor => {
        // Only add edge if it doesn't already exist to avoid duplicates
        const alreadyConnected = node1.edges.some(e => e.node === neighbor.id);
        if (!alreadyConnected) {
          cityGraph.addEdge(id1, neighbor.id, Number(neighbor.dist.toFixed(2)));
        }
      });
    }
    console.log(`✔ City Graph rebuilt dynamically with ${cityGraph.nodes.size} nodes.`);
  } catch (err) {
    console.error('Failed to rebuild dynamic city graph:', err);
  }
};

// Seed initial fallback in case of immediate calls
cityGraph.addNode(1, 40.7128, -74.0060);
cityGraph.addNode(2, 40.7282, -73.9942);
cityGraph.addNode(3, 40.7484, -73.9857);
cityGraph.addNode(4, 40.7060, -73.9968);
cityGraph.addEdge(1, 2, 5);
cityGraph.addEdge(2, 3, 3);
cityGraph.addEdge(1, 3, 6);
cityGraph.addEdge(2, 4, 7);
cityGraph.addEdge(3, 4, 8);


exports.getRouteForEmergency = async (req, res) => {
  const { startId, endId, vehicleId } = req.body;
  
  try {
    // 1. Get current congestion from DB to calculate weights
    const TrafficData = require('../models/TrafficData');
    const dbCongestion = await TrafficData.find();
    const liveCongestion = {};
    dbCongestion.forEach(item => {
      liveCongestion[item.intersectionId] = item.congestionLevel;
    });

    // 2. Compute shortest path via Dijkstra (normalize start and end keys)
    const startKey = cityGraph.nodes.has(startId) ? startId : cityGraph.nodes.has(Number(startId)) ? Number(startId) : startId;
    const endKey = cityGraph.nodes.has(endId) ? endId : cityGraph.nodes.has(Number(endId)) ? Number(endId) : endId;

    const routeIds = cityGraph.findShortestPath(startKey, endKey, liveCongestion);
    
    if (routeIds.length === 0) {
      return res.status(404).json({ message: "No route found." });
    }

    const routeNodes = routeIds.map(id => cityGraph.nodes.get(id));

    // 3. Preempt Signals in DB (Force GREEN immediately)
    const Signal = require('../models/Signal');
    await Signal.updateMany(
      { intersectionId: { $in: routeIds.map(String) } },
      { status: 'GREEN', timer: 60, manualOverride: true, lastUpdated: new Date() }
    );

    // Emit initial emergency routing event
    if (req.io) {
      req.io.emit('emergencyRoute', {
        vehicleId,
        routeIds,
        routeNodes,
        message: "Green corridor activated for emergency vehicle."
      });
    }

    // 4. Launch simulated step-by-step GPS driving interval
    let stepIndex = 0;
    const driveInterval = setInterval(async () => {
      try {
        if (stepIndex < routeNodes.length) {
          const currentLocation = routeNodes[stepIndex];
          const currentNodeId = routeIds[stepIndex];

          // Release signal override for intersections passed
          if (stepIndex > 0) {
            const passedNodeId = routeIds[stepIndex - 1];
            await Signal.updateOne(
              { intersectionId: String(passedNodeId) },
              { manualOverride: false, timer: 30, lastUpdated: new Date() }
            );
          }

          if (req.io) {
            req.io.emit('vehicleLocationUpdate', {
              vehicleId,
              lat: currentLocation.lat,
              lng: currentLocation.lng,
              currentNodeId,
              stepIndex,
              totalSteps: routeNodes.length,
              arrived: stepIndex === routeNodes.length - 1
            });
          }
          stepIndex++;
        } else {
          clearInterval(driveInterval);
          // Release remaining signal overrides
          await Signal.updateMany(
            { intersectionId: { $in: routeIds.map(String) } },
            { manualOverride: false, timer: 30, lastUpdated: new Date() }
          );
          if (req.io) {
            req.io.emit('emergencyRouteEnded', { vehicleId });
          }
        }
      } catch (err) {
        console.error('Emergency drive simulation step error:', err);
        clearInterval(driveInterval);
      }
    }, 3000); // Progress every 3 seconds

    res.json({
      success: true,
      route: routeIds,
      coordinates: routeNodes,
      congestion: liveCongestion
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getTrafficSignals = async (req, res) => {
  try {
    const signals = await Signal.find();
    res.json(signals);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getAiPrediction = async (req, res) => {
  const intersection_id = req.query.intersection_id || "city-center";
  const vehicle_count = Number(req.query.vehicle_count) || 150;
  const average_speed = Number(req.query.average_speed) || 12.5;
  const time_of_day = req.query.time_of_day || "evening";
  const weather = req.query.weather || "clear";

  try {
    // Hit Python FastAPI
    const response = await axios.post(`${process.env.AI_SERVICE_URL}/predict-traffic`, {
      intersection_id,
      vehicle_count,
      average_speed,
      time_of_day,
      weather
    });
    res.json(response.data);
  } catch (error) {
    // Fallback logic if AI service is down (simulate ML prediction)
    let intersection_multiplier = 1.0;
    const name_lower = intersection_id.toLowerCase();
    if (name_lower.includes("times") || name_lower.includes("1")) {
      intersection_multiplier = 1.4;
    } else if (name_lower.includes("washington") || name_lower.includes("2")) {
      intersection_multiplier = 0.8;
    } else if (name_lower.includes("empire") || name_lower.includes("3")) {
      intersection_multiplier = 1.2;
    } else if (name_lower.includes("brooklyn") || name_lower.includes("4")) {
      intersection_multiplier = 1.15;
    }

    const base_congestion = (vehicle_count / 100) * 50 * intersection_multiplier;
    
    let time_multiplier = 1.0;
    if (['morning', 'evening'].includes(time_of_day)) {
      time_multiplier = 1.5;
    }
      
    let weather_multiplier = 1.0;
    if (['rain', 'snow'].includes(weather)) {
      weather_multiplier = 1.3;
    }
      
    const congestion_probability = Math.min(100, base_congestion * time_multiplier * weather_multiplier);
    
    let recommendation = "Normal Operation";
    let signal_timing = 30;
    if (congestion_probability > 80) {
      recommendation = "Activate Green Corridor for heavy lanes";
      signal_timing = 60;
    } else if (congestion_probability > 50) {
      recommendation = "Increase Green Time";
      signal_timing = 45;
    }

    res.json({
      status: "fallback",
      intersection_id,
      congestion_probability: Number(congestion_probability.toFixed(2)),
      recommended_signal_timing: signal_timing,
      recommendation: recommendation,
      timestamp: new Date().toISOString()
    });
  }
};

exports.overrideSignal = async (req, res) => {
  const { id } = req.params;
  const { status, timer, manualOverride } = req.body;

  try {
    const Signal = require('../models/Signal');
    const signal = await Signal.findOne({ intersectionId: id });
    if (!signal) {
      return res.status(404).json({ message: 'Traffic signal not found.' });
    }

    if (status) signal.status = status;
    if (timer !== undefined) signal.timer = timer;
    if (manualOverride !== undefined) signal.manualOverride = manualOverride;
    signal.lastUpdated = new Date();

    await signal.save();

    if (req.io) {
      req.io.emit('signalOverride', {
        intersectionId: id,
        status: signal.status,
        timer: signal.timer,
        manualOverride: signal.manualOverride
      });
    }

    res.json({ success: true, signal });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.analyzeCctvFrame = async (req, res) => {
  const { cameraId } = req.body;
  try {
    const response = await axios.post(`${process.env.AI_SERVICE_URL}/analyze-frame`, {
      camera_id: cameraId,
      timestamp: new Date().toISOString()
    });
    res.json(response.data);
  } catch (error) {
    // Fallback Mock detections simulating YOLOv8 output
    const mockCars = Math.floor(Math.random() * 8) + 4;
    const mockDetections = [];
    for(let i=0; i<mockCars; i++) {
      mockDetections.push({
        object: "Car",
        confidence: Number((Math.random() * 0.3 + 0.65).toFixed(2)),
        bbox: [Math.floor(Math.random()*400), Math.floor(Math.random()*300), Math.floor(Math.random()*200), Math.floor(Math.random()*150)]
      });
    }

    // Injected Alerts
    if (Math.random() > 0.5) {
      mockDetections.push({
        object: "Vehicle",
        confidence: 0.94,
        bbox: [80, 100, 250, 200],
        alert: "Illegal U-Turn Detected"
      });
    }

    res.json({
      camera_id: cameraId,
      timestamp: new Date().toISOString(),
      status: "fallback",
      detections: mockDetections,
      total_vehicles: mockCars,
      critical_alerts: mockDetections.filter(d => d.alert)
    });
  }
};

exports.registerTrafficSignal = async (req, res) => {
  const { name, lat, lng } = req.body;
  
  if (!name || lat === undefined || lng === undefined) {
    return res.status(400).json({ message: 'Name and coordinates (lat, lng) are required.' });
  }

  try {
    const Signal = require('../models/Signal');
    
    // Generate a unique ID (numeric timestamp string)
    const intersectionId = String(Date.now());
    
    // Create new signal in MongoDB
    const newSignal = new Signal({
      intersectionId,
      name,
      location: { lat, lng },
      status: 'RED',
      timer: 30,
      manualOverride: false,
      lastUpdated: new Date()
    });

    await newSignal.save();

    // Also seed a default empty traffic data metric for this intersection
    const TrafficData = require('../models/TrafficData');
    const newTraffic = new TrafficData({
      intersectionId,
      location: { lat, lng },
      congestionLevel: 20,
      vehicleCount: 15,
      averageSpeed: 25,
      timestamp: new Date()
    });
    await newTraffic.save();

    // Rebuild pathfinding graph dynamically to auto-connect this new node
    await rebuildCityGraph();

    // Broadcast new signal list to all active clients via Socket.IO if available
    if (req.io) {
      const signals = await Signal.find();
      req.io.emit('signalsUpdate', signals);
    }

    res.status(201).json({ success: true, signal: newSignal });
  } catch (error) {
    res.status(500).json({ message: 'Failed to register smart signal.', error: error.message });
  }
};

exports.seedCitySignals = async (req, res) => {
  const { cityName, lat, lng } = req.body;

  if (!cityName || lat === undefined || lng === undefined) {
    return res.status(400).json({ message: 'City name and coordinates (lat, lng) are required.' });
  }

  try {
    const Signal = require('../models/Signal');
    const TrafficData = require('../models/TrafficData');

    // 1. Check if there are already signals close to this location (e.g. within 0.05 degrees ~ 5.5km)
    const latDelta = 0.05;
    const lngDelta = 0.05;
    const existingCloseSignals = await Signal.find({
      'location.lat': { $gte: lat - latDelta, $lte: lat + latDelta },
      'location.lng': { $gte: lng - lngDelta, $lte: lng + lngDelta }
    });

    if (existingCloseSignals.length > 0) {
      // Signals already exist in this area, no need to auto-seed.
      return res.json({
        success: true,
        message: 'City already populated with smart traffic nodes.',
        signalsCount: existingCloseSignals.length,
        seeded: false
      });
    }

    // 2. No signals nearby, seed a diamond shape grid of 4 intersections around the coordinates
    const cleanCityName = cityName.split(',')[0].trim();
    const offsets = [
      { idSuffix: '-N', latOffset: 0.004, lngOffset: 0, nameSuffix: 'North Avenue' },
      { idSuffix: '-E', latOffset: 0, lngOffset: 0.005, nameSuffix: 'East Boulevard' },
      { idSuffix: '-S', latOffset: -0.004, lngOffset: 0, nameSuffix: 'South Parkway' },
      { idSuffix: '-W', latOffset: 0, lngOffset: -0.005, nameSuffix: 'West Expressway' }
    ];

    const seededSignals = [];
    const baseTimestamp = Date.now();

    for (let i = 0; i < offsets.length; i++) {
      const offset = offsets[i];
      const intersectionId = `city-${baseTimestamp}-${i}`;
      const name = `${cleanCityName} ${offset.nameSuffix}`;
      const signalLat = lat + offset.latOffset;
      const signalLng = lng + offset.lngOffset;

      // Create new signal doc
      const newSignal = new Signal({
        intersectionId,
        name,
        location: { lat: signalLat, lng: signalLng },
        status: i % 2 === 0 ? 'GREEN' : 'RED',
        timer: i % 2 === 0 ? 30 : 15,
        manualOverride: false,
        lastUpdated: new Date()
      });
      await newSignal.save();

      // Create matching traffic metrics
      const newTraffic = new TrafficData({
        intersectionId,
        location: { lat: signalLat, lng: signalLng },
        congestionLevel: Math.floor(Math.random() * 55) + 30, // 30% to 85%
        vehicleCount: Math.floor(Math.random() * 60) + 25,
        averageSpeed: Math.floor(Math.random() * 20) + 15,
        timestamp: new Date()
      });
      await newTraffic.save();

      seededSignals.push(newSignal);
    }

    // 3. Rebuild city graph dynamically to calculate and set the nearest neighbor weights
    await rebuildCityGraph();

    // 4. Broadcast updated signals to all connected clients over socket
    if (req.io) {
      const allSignals = await Signal.find();
      req.io.emit('signalsUpdate', allSignals);
    }

    res.status(201).json({
      success: true,
      message: `Successfully seeded dynamic traffic grid with 4 nodes around ${cleanCityName}!`,
      signals: seededSignals,
      seeded: true
    });

  } catch (error) {
    console.error('Failed to auto-seed city signals on search:', error);
    res.status(500).json({ message: 'Error auto-seeding city signals.', error: error.message });
  }
};

exports.rebuildCityGraph = rebuildCityGraph;

