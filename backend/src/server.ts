import "dotenv/config";
import { app } from "./app.js";

const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  console.info(`Agricultural Market Prices API listening on port ${port}`);
});
