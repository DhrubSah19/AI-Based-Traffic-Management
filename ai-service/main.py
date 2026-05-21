from fastapi import FastAPI
from pydantic import BaseModel
import random
from datetime import datetime

app = FastAPI(title="Smart Traffic AI Service")

class TrafficData(BaseModel):
    intersection_id: str
    vehicle_count: int
    average_speed: float
    time_of_day: str  # 'morning', 'afternoon', 'evening', 'night'
    weather: str

class RouteRequest(BaseModel):
    start_lat: float
    start_lng: float
    end_lat: float
    end_lng: float
    vehicle_type: str

@app.get("/")
def read_root():
    return {"message": "Traffic AI Service is running"}

@app.post("/predict-traffic")
def predict_traffic(data: TrafficData):
    # Dynamic logic depending on chosen intersection
    intersection_multiplier = 1.0
    name_lower = data.intersection_id.lower()
    if "times" in name_lower or "1" in name_lower:
        intersection_multiplier = 1.4
    elif "washington" in name_lower or "2" in name_lower:
        intersection_multiplier = 0.8
    elif "empire" in name_lower or "3" in name_lower:
        intersection_multiplier = 1.2
    elif "brooklyn" in name_lower or "4" in name_lower:
        intersection_multiplier = 1.15

    base_congestion = (data.vehicle_count / 100) * 50 * intersection_multiplier
    
    time_multiplier = 1.0
    if data.time_of_day in ['morning', 'evening']:
        time_multiplier = 1.5
        
    weather_multiplier = 1.0
    if data.weather in ['rain', 'snow']:
        weather_multiplier = 1.3
        
    congestion_probability = min(100, base_congestion * time_multiplier * weather_multiplier)
    
    # Simple recommendation
    if congestion_probability > 80:
        recommendation = "Activate Green Corridor for heavy lanes"
        signal_timing = 60 # seconds
    elif congestion_probability > 50:
        recommendation = "Increase Green Time"
        signal_timing = 45
    else:
        recommendation = "Normal Operation"
        signal_timing = 30
        
    return {
        "intersection_id": data.intersection_id,
        "congestion_probability": round(congestion_probability, 2),
        "recommended_signal_timing": signal_timing,
        "recommendation": recommendation,
        "timestamp": datetime.now().isoformat()
    }

@app.post("/optimize-route")
def optimize_route(req: RouteRequest):
    # Dummy A*/Dijkstra algorithm response
    return {
        "status": "success",
        "estimated_time_minutes": random.randint(5, 20),
        "route_waypoints": [
            {"lat": req.start_lat, "lng": req.start_lng},
            {"lat": req.start_lat + 0.01, "lng": req.start_lng + 0.01},
            {"lat": req.end_lat, "lng": req.end_lng}
        ]
    }

class FrameRequest(BaseModel):
    camera_id: str
    timestamp: str

@app.post("/analyze-frame")
def analyze_frame(req: FrameRequest):
    # Simulated YOLOv8 Detection output
    detections = []
    
    # Randomly inject anomalies
    if random.random() > 0.7:
        detections.append({
            "object": "Vehicle",
            "confidence": round(random.uniform(0.85, 0.99), 2),
            "bbox": [100, 150, 300, 250],
            "alert": "Illegal U-Turn Detected"
        })
    elif random.random() > 0.8:
         detections.append({
            "object": "Pedestrian",
            "confidence": round(random.uniform(0.70, 0.95), 2),
            "bbox": [50, 400, 120, 500],
            "alert": "Jaywalking"
        })       

    # Always detect some regular traffic
    num_cars = random.randint(3, 15)
    for i in range(num_cars):
        detections.append({
            "object": "Car",
            "confidence": round(random.uniform(0.60, 0.95), 2),
            "bbox": [random.randint(0, 400), random.randint(0, 300), random.randint(400, 600), random.randint(300, 500)]
        })

    return {
        "camera_id": req.camera_id,
        "timestamp": req.timestamp,
        "status": "analyzed",
        "detections": detections,
        "total_vehicles": num_cars,
        "critical_alerts": [d for d in detections if "alert" in d]
    }
