import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/idParam";
import { createEvent, getEventById, getEvents } from "./event.controller";
import { createEventBodySchema, listEventsQuerySchema } from "./event.validation";

const router = Router();

router.post(
  "/",
  authenticate,
  authorize("organizer"),
  validate({ body: createEventBodySchema }),
  createEvent,
);
router.get("/", validate({ query: listEventsQuerySchema }), getEvents);
router.get("/:id", validate({ params: idParamSchema }), getEventById);

export default router;
