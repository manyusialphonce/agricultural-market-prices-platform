import { Router, type Router as ExpressRouter } from "express";

export const healthRouter: ExpressRouter = Router();

// Readiness is intentionally separate from liveness. Database readiness will
// be added when PostgreSQL ownership is migrated from the Next.js app.
healthRouter.get("/ready", (_request, response) => {
  response.status(200).json({
    data: {
      service: "agricultural-market-prices-api",
      status: "ready",
      dependencies: { database: "not-integrated-yet" },
    },
  });
});
