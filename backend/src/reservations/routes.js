import { Router } from "express";
import { Reservation } from "../../models/reservation.js";
import { requireStaff } from "../auth.js";
const router = Router();
router.get("/", requireStaff, async (req, res) => {
  const reservations = await Reservation.find({
    date: { $gte: new Date(Date.now() - 86400000) },
  })
    .sort({ date: 1, time: 1 })
    .limit(300)
    .lean();
  res.json({ reservations });
});
router.post("/", async (req, res) => {
  const { firstName, lastName, email, phone, date, time, guests } =
    req.body || {};
  const at = new Date(date + "T" + time + ":00+05:30");
  if (
    ![firstName, lastName, email, phone, date, time].every(
      (v) => typeof v === "string",
    ) ||
    !Number.isInteger(guests) ||
    guests > 8 ||
    !["12:30", "13:30", "18:30", "19:30", "20:30"].includes(time) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    !(at > new Date()) ||
    new Date(at.getTime() + 19800000).toISOString().slice(0, 10) !== date
  )
    return res
      .status(400)
      .json({ message: "Choose a valid future date and time in India." });
  const capacity = Number(process.env.TABLES_PER_SLOT || 10);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100)
    return res.status(503).json({ message: "Reservations are unavailable." });
  // Each unique slot is claimed atomically, including under concurrent requests.
  // Pre-upgrade bookings stored the calendar day separately at UTC midnight.
  const legacy = await Reservation.countDocuments({
    slot: { $exists: false },
    date: new Date(date),
    time,
  });
  for (let table = 1; table <= capacity - legacy; table++) {
    try {
      const saved = await Reservation.create({
        firstName,
        lastName,
        email,
        phone,
        date: at,
        time,
        guests,
        slot: at.toISOString() + "-" + table,
        contactSlot: at.toISOString() + "-" + phone.trim(),
      });
      return res
        .status(201)
        .json({ success: true, id: saved.id, message: "Table reserved." });
    } catch (err) {
      if (err.code !== 11000) throw err;
      if (err.keyPattern?.contactSlot)
        return res
          .status(409)
          .json({ message: "This phone already has a booking for this time." });
    }
  }
  res.status(409).json({
    message: "All tables at this time are taken. Please choose another time.",
  });
});
export default router;
