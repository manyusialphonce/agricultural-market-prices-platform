import { app } from "./app.js";

// Vercel detects this Express entrypoint and serves it as a Node.js Function.
// Local development continues to use src/server.ts and the same Express app.
export default app;
