import mongoose from "mongoose";
import { OrderHistory } from "../models/orderHistory.js";
import { Reservation } from "../models/reservation.js";
let connection;
export function connect() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
  if (!connection)
    connection = mongoose
      .connect(process.env.MONGO_URI, {
        dbName: process.env.MONGO_DB || "Restaurant-Booking",
        serverSelectionTimeoutMS: 6000,
        maxPoolSize: 10,
      })
      .then(async () => {
        await Promise.all([OrderHistory.init(), Reservation.init()]);
      })
      .catch((err) => {
        connection = undefined;
        throw err;
      });
  return connection;
}
