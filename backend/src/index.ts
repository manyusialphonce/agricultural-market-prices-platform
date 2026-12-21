import { app } from "./app.js";

// Vercel's Express runtime loads this CommonJS module as the application handler.
// Local development continues to use src/server.ts and the same Express app.
export = app;
