import { Router, type Router as ExpressRouter } from "express";
import { checkDatabaseConnection } from "../../database.js";

export const healthRouter: ExpressRouter = Router();

healthRouter.get("/ready", async (_request, response) => {
  try {
    await checkDatabaseConnection();
    response.status(200).json({
      data: {
        service: "agricultural-market-prices-api",
        status: "ready",
        dependencies: { database: "connected" },
      },
    });
  } catch {
    response.status(503).json({
      error: {
        code: "SERVICE_NOT_READY",
        message: "A required service is currently unavailable.",
      },
      data: {
        service: "agricultural-market-prices-api",
        status: "not-ready",
        dependencies: { database: "unavailable" },
      },
    });
  }
});
