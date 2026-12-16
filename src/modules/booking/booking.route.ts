import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/idParam";
import { cancelBooking, createBooking, getMyBookings } from "./booking.controller";
import { createBookingBodySchema } from "./booking.validation";

const router = Router();

router.post(
  "/",
  authenticate,
  validate({ body: createBookingBodySchema }),
  createBooking,
);

router.get("/", authenticate, getMyBookings);

router.patch(
  "/:id/cancel",
  authenticate,
  validate({ params: idParamSchema }),
  cancelBooking,
);

export default router;