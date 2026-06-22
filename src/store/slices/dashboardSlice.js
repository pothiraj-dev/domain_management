import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  stats: {
    domains: {
      expired: 0,
      expiring: 0,
      active: 0,
      total: 0,
    },
    // ...other stats
  },
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setDashboardStats: (state, action) => {
      state.stats = action.payload;
    },
  },
});

export const { setDashboardStats } = dashboardSlice.actions;
export default dashboardSlice.reducer; 