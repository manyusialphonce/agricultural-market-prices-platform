import { app } from "./app.js";

// Vercel's Express runtime detects this TypeScript entrypoint and invokes
// the exported Express application as a serverless function.
// Local development continues to use src/server.ts.
export = app;
