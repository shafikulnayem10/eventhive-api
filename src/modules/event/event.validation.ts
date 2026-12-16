import { z } from "zod";

const POSTGRES_INTEGER_MAX = 2147483647;
const PRICE_MAX = 99999999.99;

const requiredText = (label: string) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`);

const eventDateSchema = z.iso.datetime({
  offset: true,
  local: true,
  error: "Date must be a valid ISO 8601 date-time",
});

const totalSeatsSchema = z
  .number({ error: "Total seats must be a number" })
  .int("Total seats must be a whole number")
  .min(1, "Total seats must be at least 1")
  .max(POSTGRES_INTEGER_MAX, "Total seats is too large");

const priceSchema = z
  .number({ error: "Price must be a number" })
  .min(0, "Price must be 0 or greater")
  .max(PRICE_MAX, "Price is too large")
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
    "Price can have at most 2 decimal places",
  );

export const createEventBodySchema = z.object({
  title: requiredText("Title"),
  description: requiredText("Description"),
  category: requiredText("Category"),
  date: eventDateSchema,
  location: requiredText("Location"),
  total_seats: totalSeatsSchema,
  price: priceSchema,
});

export const updateEventBodySchema = createEventBodySchema.partial().refine(
  (body) => Object.keys(body).length > 0,
  { message: "At least one field is required", path: ["body"] },
);

export const listEventsQuerySchema = z.object({
  search: z.string({ error: "Search must be a single text value" }).optional(),
});

export type CreateEventBody = z.infer<typeof createEventBodySchema>;

export type UpdateEventBody = z.infer<typeof updateEventBodySchema>;