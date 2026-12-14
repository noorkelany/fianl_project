/**
 * API Configuration
 *
 * Creates a shared Axios instance for communication
 * between the frontend and backend.
 */

import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
