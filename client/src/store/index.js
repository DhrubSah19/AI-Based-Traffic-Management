import { configureStore } from '@reduxjs/toolkit';
import trafficReducer from './trafficSlice';
import authReducer from './authSlice';

export const store = configureStore({
  reducer: {
    traffic: trafficReducer,
    auth: authReducer,
  },
});
