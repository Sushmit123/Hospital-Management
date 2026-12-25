import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { loginRequest } from "../../services/api/authApi.js";

const STORAGE_KEY = "hospital_auth";

function readStoredAuth() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (stored?.token && stored?.user) return stored;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return null;
}

const savedAuth = readStoredAuth();

export const signIn = createAsyncThunk(
  "auth/signIn",
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await loginRequest(credentials);
      return { token: data.access_token, user: data.user };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail || "Unable to sign in. Check your connection and try again.",
      );
    }
  },
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    token: savedAuth?.token || null,
    user: savedAuth?.user || null,
    status: "idle",
    error: null,
  },
  reducers: {
    signOut(state) {
      state.token = null;
      state.user = null;
      state.status = "idle";
      state.error = null;
      localStorage.removeItem(STORAGE_KEY);
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(signIn.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(signIn.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.status = "idle";
        localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
      })
      .addCase(signIn.rejected, (state, action) => {
        state.status = "idle";
        state.error = action.payload;
      });
  },
});

export const { signOut, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
