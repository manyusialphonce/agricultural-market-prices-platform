// Vercel detects this existing entrypoint before running the service build.
// The build script creates the fully bundled CommonJS Express application.
module.exports = require("../dist/vercel.cjs");
