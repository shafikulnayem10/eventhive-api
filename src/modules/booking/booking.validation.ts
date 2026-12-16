import { z } from "zod";

const POSTGRES_INTEGER_MAX = 2147483647;

export const createBookingBodySchema = z.object({
  event_id: z
    .number({ error: "Event id must be a number" })
    .int("Event id must be a whole number")
    .min(1, "Event id must be at least 1")
    .max(POSTGRES_INTEGER_MAX, "Event id is too large"),
  tickets_booked: z
    .number({ error: "Tickets booked must be a number" })
    .int("Tickets booked must be a whole number")
    .min(1, "Must be at least 1")
    .max(POSTGRES_INTEGER_MAX, "Tickets booked is too large"),
});

export type CreateBookingBody = z.infer<typeof createBookingBodySchema>;