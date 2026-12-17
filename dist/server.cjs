
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/server.ts
var server_exports = {};
__export(server_exports, {
  default: () => server_default
});
module.exports = __toCommonJS(server_exports);

// src/app.ts
var import_express4 = __toESM(require("express"), 1);

// src/middleware/error.middleware.ts
var import_zod = require("zod");

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
};

// src/utils/sendResponse.ts
function sendResponse(res, statusCode, message, data) {
  res.status(statusCode).json({
    success: true,
    message,
    data
  });
}
function sendError(res, statusCode, message, errors) {
  const body = {
    success: false,
    message
  };
  if (errors) {
    body.errors = errors;
  }
  res.status(statusCode).json(body);
}

// src/middleware/error.middleware.ts
var notFoundHandler = (_req, _res, next) => {
  next(new AppError(404, "Route not found"));
};
var errorHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.message, err.errors);
    return;
  }
  if (err instanceof import_zod.ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.map(String).join("."),
      message: issue.message
    }));
    sendError(res, 400, "Validation Error", errors);
    return;
  }
  if (err instanceof SyntaxError && "body" in err) {
    sendError(res, 400, "Invalid JSON in request body");
    return;
  }
  console.error(err);
  sendError(res, 500, "Internal server error");
};

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/middleware/validate.middleware.ts
function validate(schemas) {
  return (req, _res, next) => {
    if (schemas.body) {
      req.body = schemas.body.parse(req.body ?? {});
    }
    if (schemas.params) {
      schemas.params.parse(req.params);
    }
    if (schemas.query) {
      schemas.query.parse(req.query);
    }
    next();
  };
}

// src/modules/auth/auth.service.ts
var import_bcrypt = __toESM(require("bcrypt"), 1);

// src/config/db.ts
var import_pg = require("pg");

// src/config/env.ts
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config({ quiet: true });
function getEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
var port = Number(getEnv("PORT"));
if (!Number.isInteger(port) || port <= 0) {
  throw new Error("PORT must be a positive integer");
}
var env = {
  port,
  databaseUrl: getEnv("DATABASE_URL"),
  jwtSecret: getEnv("JWT_SECRET"),
  jwtExpiresIn: getEnv("JWT_EXPIRES_IN")
};

// src/config/db.ts
var pool = new import_pg.Pool({
  connectionString: env.databaseUrl
});
pool.on("error", (error) => {
  console.error("Unexpected error on idle database client:", error.message);
});
async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// src/utils/jwt.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
function signToken(payload) {
  return import_jsonwebtoken.default.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });
}
function verifyToken(token) {
  const decoded = import_jsonwebtoken.default.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  if (typeof decoded === "string" || typeof decoded.id !== "number" || decoded.role !== "attendee" && decoded.role !== "organizer") {
    throw new Error("Invalid token payload");
  }
  return { id: decoded.id, role: decoded.role };
}

// src/modules/auth/auth.service.ts
var SALT_ROUNDS = 10;
var UNIQUE_VIOLATION_CODE = "23505";
function isUniqueViolation(error) {
  return typeof error === "object" && error !== null && "code" in error && error.code === UNIQUE_VIOLATION_CODE;
}
async function signup(input) {
  const passwordHash = await import_bcrypt.default.hash(input.password, SALT_ROUNDS);
  const role = input.role ?? "attendee";
  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [input.name, input.email, passwordHash, role]
    );
    return result.rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, "Email already registered");
    }
    throw error;
  }
}
async function login(input) {
  const result = await pool.query(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [input.email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }
  const passwordMatches = await import_bcrypt.default.compare(input.password, user.password);
  if (!passwordMatches) {
    throw new AppError(401, "Invalid email or password");
  }
  const token = signToken({ id: user.id, role: user.role });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
}

// src/modules/auth/auth.controller.ts
var signup2 = async (req, res) => {
  const body = req.body;
  const user = await signup(body);
  sendResponse(res, 201, "User registered successfully", user);
};
var login2 = async (req, res) => {
  const body = req.body;
  const result = await login(body);
  sendResponse(res, 200, "Login successful", result);
};

// src/modules/auth/auth.validation.ts
var import_zod2 = require("zod");
var emailSchema = import_zod2.z.string({ error: "Email is required" }).trim().toLowerCase().pipe(import_zod2.z.email("Invalid email address"));
var signupBodySchema = import_zod2.z.object({
  name: import_zod2.z.string({ error: "Name is required" }).trim().min(1, "Name is required"),
  email: emailSchema,
  password: import_zod2.z.string({ error: "Password is required" }).min(6, "Password must be at least 6 characters"),
  role: import_zod2.z.enum(["attendee", "organizer"], {
    error: "Role must be either attendee or organizer"
  }).optional()
});
var loginBodySchema = import_zod2.z.object({
  email: emailSchema,
  password: import_zod2.z.string({ error: "Password is required" }).min(1, "Password is required")
});

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post("/signup", validate({ body: signupBodySchema }), signup2);
router.post("/login", validate({ body: loginBodySchema }), login2);
var auth_route_default = router;

// src/modules/booking/booking.route.ts
var import_express2 = require("express");

// src/middleware/auth.middleware.ts
function extractToken(header) {
  if (!header) {
    return null;
  }
  const value = header.trim();
  if (value.toLowerCase().startsWith("bearer ")) {
    return value.slice(7).trim() || null;
  }
  return value || null;
}
var authenticate = (req, _res, next) => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    throw new AppError(401, "Authentication required: token is missing");
  }
  try {
    req.user = verifyToken(token);
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }
  next();
};
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AppError(401, "Authentication required");
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, "You do not have permission to perform this action");
    }
    next();
  };
}
function getAuthUser(req) {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }
  return req.user;
}

// src/utils/idParam.ts
var import_zod3 = require("zod");
var POSTGRES_INTEGER_MAX = 2147483647;
function isValidId(value) {
  if (!/^\d+$/.test(value)) {
    return false;
  }
  const id = Number(value);
  return Number.isSafeInteger(id) && id >= 1 && id <= POSTGRES_INTEGER_MAX;
}
var idParamSchema = import_zod3.z.object({
  id: import_zod3.z.string().refine(isValidId, "Invalid id")
});

// src/modules/booking/booking.service.ts
var NUMERIC_OVERFLOW_CODE = "22003";
var BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked, total_price,
  status, created_at, updated_at`;
function hasCode(error, code) {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
async function createBooking(input, attendeeId) {
  return withTransaction(async (client) => {
    const eventResult = await client.query(
      `SELECT organizer_id, date, price, available_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [input.event_id]
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === attendeeId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }
    if (event.date.getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for an event that has already passed");
    }
    if (event.available_seats < input.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }
    let booking;
    try {
      const bookingResult = await client.query(
        `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
         VALUES ($1, $2, $3::integer, $4::numeric * $3::integer)
         RETURNING id, event_id, attendee_id, tickets_booked, total_price,
                   status, created_at, updated_at`,
        [input.event_id, attendeeId, input.tickets_booked, event.price]
      );
      booking = bookingResult.rows[0];
    } catch (error) {
      if (hasCode(error, NUMERIC_OVERFLOW_CODE)) {
        throw new AppError(400, "Total price is too large for this booking");
      }
      throw error;
    }
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [input.tickets_booked, input.event_id]
    );
    return booking;
  });
}
async function getUserBookings(attendeeId) {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId]
  );
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at
  }));
}
async function cancelBooking(bookingId, userId) {
  return withTransaction(async (client) => {
    const lookupResult = await client.query(
      `SELECT event_id, attendee_id
       FROM bookings
       WHERE id = $1`,
      [bookingId]
    );
    const found = lookupResult.rows[0];
    if (!found) {
      throw new AppError(404, "Booking not found");
    }
    if (found.attendee_id !== userId) {
      throw new AppError(403, "You can only cancel your own bookings");
    }
    const eventResult = await client.query(
      `SELECT date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [found.event_id]
    );
    const bookingResult = await client.query(
      `SELECT ${BOOKING_COLUMNS}
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId]
    );
    const event = eventResult.rows[0];
    const booking = bookingResult.rows[0];
    if (!event || !booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }
    if (event.date.getTime() <= Date.now()) {
      throw new AppError(400, "Cannot cancel a booking for an event that has already passed");
    }
    const updatedResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    return updatedResult.rows[0];
  });
}

// src/modules/booking/booking.controller.ts
var createBooking2 = async (req, res) => {
  const body = req.body;
  const user = getAuthUser(req);
  const booking = await createBooking(body, user.id);
  sendResponse(res, 201, "Tickets booked successfully", booking);
};
var getMyBookings = async (req, res) => {
  const user = getAuthUser(req);
  const bookings = await getUserBookings(user.id);
  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};
var cancelBooking2 = async (req, res) => {
  const user = getAuthUser(req);
  const booking = await cancelBooking(Number(req.params.id), user.id);
  sendResponse(res, 200, "Booking cancelled successfully", booking);
};

// src/modules/booking/booking.validation.ts
var import_zod4 = require("zod");
var POSTGRES_INTEGER_MAX2 = 2147483647;
var createBookingBodySchema = import_zod4.z.object({
  event_id: import_zod4.z.number({ error: "Event id must be a number" }).int("Event id must be a whole number").min(1, "Event id must be at least 1").max(POSTGRES_INTEGER_MAX2, "Event id is too large"),
  tickets_booked: import_zod4.z.number({ error: "Tickets booked must be a number" }).int("Tickets booked must be a whole number").min(1, "Must be at least 1").max(POSTGRES_INTEGER_MAX2, "Tickets booked is too large")
});

// src/modules/booking/booking.route.ts
var router2 = (0, import_express2.Router)();
router2.post(
  "/",
  authenticate,
  validate({ body: createBookingBodySchema }),
  createBooking2
);
router2.get("/", authenticate, getMyBookings);
router2.patch(
  "/:id/cancel",
  authenticate,
  validate({ params: idParamSchema }),
  cancelBooking2
);
var booking_route_default = router2;

// src/modules/event/event.route.ts
var import_express3 = require("express");

// src/modules/event/event.service.ts
var EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;
async function createEvent(input, organizerId) {
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location,
        total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${EVENT_COLUMNS}`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId
    ]
  );
  return result.rows[0];
}
function escapeLikePattern(text) {
  return text.replace(/[\\%_]/g, "\\$&");
}
async function getAllEvents(search) {
  if (search) {
    const result2 = await pool.query(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [`%${escapeLikePattern(search)}%`]
    );
    return result2.rows;
  }
  const result = await pool.query(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     ORDER BY created_at DESC, id DESC`
  );
  return result.rows;
}
async function getEventById(eventId) {
  const result = await pool.query(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at,
            u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [eventId]
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email
    },
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}
async function getOwnedEventForUpdate(client, eventId, userId) {
  const result = await client.query(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     WHERE id = $1
     FOR UPDATE`,
    [eventId]
  );
  const event = result.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, "You can only modify your own events");
  }
  return event;
}
async function updateEvent(eventId, userId, input) {
  return withTransaction(async (client) => {
    await getOwnedEventForUpdate(client, eventId, userId);
    const assignments = [];
    const values = [];
    const setColumn = (column, value) => {
      values.push(value);
      assignments.push(`${column} = $${values.length}`);
    };
    if (input.title !== void 0) setColumn("title", input.title);
    if (input.description !== void 0) setColumn("description", input.description);
    if (input.category !== void 0) setColumn("category", input.category);
    if (input.date !== void 0) setColumn("date", input.date);
    if (input.location !== void 0) setColumn("location", input.location);
    if (input.price !== void 0) setColumn("price", input.price);
    if (input.total_seats !== void 0) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId]
      );
      const sold = Number(soldResult.rows[0].sold);
      const newAvailableSeats = input.total_seats - sold;
      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          `Total seats cannot be lower than the ${sold} tickets already sold`
        );
      }
      setColumn("total_seats", input.total_seats);
      setColumn("available_seats", newAvailableSeats);
    }
    values.push(eventId);
    const result = await client.query(
      `UPDATE events
       SET ${assignments.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING ${EVENT_COLUMNS}`,
      values
    );
    return result.rows[0];
  });
}
async function deleteEvent(eventId, userId) {
  await withTransaction(async (client) => {
    await getOwnedEventForUpdate(client, eventId, userId);
    const confirmed = await client.query(
      `SELECT 1
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'
       LIMIT 1`,
      [eventId]
    );
    if (confirmed.rowCount) {
      throw new AppError(400, "Cannot delete an event that has confirmed bookings");
    }
    await client.query("DELETE FROM events WHERE id = $1", [eventId]);
  });
}

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res) => {
  const body = req.body;
  const user = getAuthUser(req);
  const event = await createEvent(body, user.id);
  sendResponse(res, 201, "Event created successfully", event);
};
var getEvents = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const events = await getAllEvents(search);
  sendResponse(res, 200, "Events retrieved successfully", events);
};
var getEventById2 = async (req, res) => {
  const event = await getEventById(Number(req.params.id));
  sendResponse(res, 200, "Event retrieved successfully", event);
};
var updateEvent2 = async (req, res) => {
  const body = req.body;
  const user = getAuthUser(req);
  const event = await updateEvent(Number(req.params.id), user.id, body);
  sendResponse(res, 200, "Event updated successfully", event);
};
var deleteEvent2 = async (req, res) => {
  const user = getAuthUser(req);
  await deleteEvent(Number(req.params.id), user.id);
  sendResponse(res, 200, "Event deleted successfully", null);
};

// src/modules/event/event.validation.ts
var import_zod5 = require("zod");
var POSTGRES_INTEGER_MAX3 = 2147483647;
var PRICE_MAX = 9999999999e-2;
var requiredText = (label) => import_zod5.z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`);
var eventDateSchema = import_zod5.z.iso.datetime({
  offset: true,
  local: true,
  error: "Date must be a valid ISO 8601 date-time"
});
var totalSeatsSchema = import_zod5.z.number({ error: "Total seats must be a number" }).int("Total seats must be a whole number").min(1, "Total seats must be at least 1").max(POSTGRES_INTEGER_MAX3, "Total seats is too large");
var priceSchema = import_zod5.z.number({ error: "Price must be a number" }).min(0, "Price must be 0 or greater").max(PRICE_MAX, "Price is too large").refine(
  (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
  "Price can have at most 2 decimal places"
);
var createEventBodySchema = import_zod5.z.object({
  title: requiredText("Title"),
  description: requiredText("Description"),
  category: requiredText("Category"),
  date: eventDateSchema,
  location: requiredText("Location"),
  total_seats: totalSeatsSchema,
  price: priceSchema
});
var updateEventBodySchema = createEventBodySchema.partial().refine(
  (body) => Object.keys(body).length > 0,
  { message: "At least one field is required", path: ["body"] }
);
var listEventsQuerySchema = import_zod5.z.object({
  search: import_zod5.z.string({ error: "Search must be a single text value" }).optional()
});

// src/modules/event/event.route.ts
var router3 = (0, import_express3.Router)();
router3.post(
  "/",
  authenticate,
  authorize("organizer"),
  validate({ body: createEventBodySchema }),
  createEvent2
);
router3.get("/", validate({ query: listEventsQuerySchema }), getEvents);
router3.get("/:id", validate({ params: idParamSchema }), getEventById2);
router3.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate({ params: idParamSchema, body: updateEventBodySchema }),
  updateEvent2
);
router3.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate({ params: idParamSchema }),
  deleteEvent2
);
var event_route_default = router3;

// src/app.ts
var app = (0, import_express4.default)();
app.use(import_express4.default.json());
app.use("/api/v1/auth", auth_route_default);
app.use("/api/v1/events", event_route_default);
app.use("/api/v1/bookings", booking_route_default);
app.use(notFoundHandler);
app.use(errorHandler);
var app_default = app;

// src/server.ts
app_default.listen(env.port, () => {
  console.log(`EventHive API is running on port ${env.port}`);
});
pool.query("SELECT 1").then(() => {
  console.log("Database connected");
}).catch((error) => {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error("Database connection failed:", message);
});
var server_default = app_default;
//# sourceMappingURL=server.cjs.map