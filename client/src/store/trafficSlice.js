import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  intersections: [],
  metrics: {
    activeVehicles: 0,
    avgTravelTime: 0,
    activeEmergencies: 0,
    aiOptimizations: 0
  },
  isConnected: false
};

const trafficSlice = createSlice({
  name: 'traffic',
  initialState,
  reducers: {
    setConnectionStatus: (state, action) => {
      state.isConnected = action.payload;
    },
    updateIntersections: (state, action) => {
      state.intersections = action.payload;
    },
    updateMetrics: (state, action) => {
      state.metrics = action.payload;
    }
  }
});

export const { setConnectionStatus, updateIntersections, updateMetrics } = trafficSlice.actions;
export default trafficSlice.reducer;
