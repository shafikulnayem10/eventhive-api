import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/idParam";
import {createEvent,deleteEvent,getEventById,getEvents,updateEvent,} from "./event.controller";
import {createEventBodySchema,listEventsQuerySchema,updateEventBodySchema,} from "./event.validation";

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
router.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate({ params: idParamSchema, body: updateEventBodySchema }),
  updateEvent,
);
router.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate({ params: idParamSchema }),
  deleteEvent,
);

export default router;