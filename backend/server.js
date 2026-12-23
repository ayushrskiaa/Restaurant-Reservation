import app from "./app.js";
import { connect } from "./src/db.js";
import mongoose from "mongoose";
try {
  await connect();
  const server = app.listen(
    Number(process.env.PORT || 4000),
    process.env.HOST || "127.0.0.1",
    () =>
      console.info("Orderlytics API listening on port", server.address().port),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close(() => mongoose.disconnect()));
} catch {
  console.error(
    "Could not start API. Check MongoDB configuration and indexes.",
  );
  process.exitCode = 1;
  await mongoose.disconnect();
}
