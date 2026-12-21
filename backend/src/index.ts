import { app } from "./app.js";

// Vercel invokes this CommonJS-compatible Express export as a serverless
// function. Local development continues to use src/server.ts.
export = app;
