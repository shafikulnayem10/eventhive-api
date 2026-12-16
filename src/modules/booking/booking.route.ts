import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { createBooking, getMyBookings } from "./booking.controller";
import { createBookingBodySchema } from "./booking.validation";

const router = Router();

router.post(
  "/",
  authenticate,
  validate({ body: createBookingBodySchema }),
  createBooking,
);
router.get("/", authenticate, getMyBookings);

export default router;