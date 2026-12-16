import { pool, withTransaction } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { CreateBookingBody } from "./booking.validation";

const NUMERIC_OVERFLOW_CODE = "22003";
const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked, total_price,
  status, created_at, updated_at`;

export interface BookingRecord {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}

export interface BookingListItem {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
}

interface BookingListRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

interface EventForBooking {
  organizer_id: number;
  date: Date;
  price: string;
  available_seats: number;
}

function hasCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

export async function createBooking(
  input: CreateBookingBody,
  attendeeId: number,
): Promise<BookingRecord> {
  return withTransaction(async (client) => {
    const eventResult = await client.query<EventForBooking>(
      `SELECT organizer_id, date, price, available_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [input.event_id],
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

    let booking: BookingRecord;

    try {
      const bookingResult = await client.query<BookingRecord>(
        `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
         VALUES ($1, $2, $3::integer, $4::numeric * $3::integer)
         RETURNING id, event_id, attendee_id, tickets_booked, total_price,
                   status, created_at, updated_at`,
        [input.event_id, attendeeId, input.tickets_booked, event.price],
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
      [input.tickets_booked, input.event_id],
    );

    return booking;
  });
}

export async function getUserBookings(attendeeId: number): Promise<BookingListItem[]> {
  const result = await pool.query<BookingListRow>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
}

export async function cancelBooking(
  bookingId: number,
  userId: number,
): Promise<BookingRecord> {
  return withTransaction(async (client) => {
    const lookupResult = await client.query<{ event_id: number; attendee_id: number }>(
      `SELECT event_id, attendee_id
       FROM bookings
       WHERE id = $1`,
      [bookingId],
    );

    const found = lookupResult.rows[0];

    if (!found) {
      throw new AppError(404, "Booking not found");
    }

    if (found.attendee_id !== userId) {
      throw new AppError(403, "You can only cancel your own bookings");
    }

    const eventResult = await client.query<{ date: Date }>(
      `SELECT date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [found.event_id],
    );

    const bookingResult = await client.query<BookingRecord>(
      `SELECT ${BOOKING_COLUMNS}
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId],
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

    const updatedResult = await client.query<BookingRecord>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [bookingId],
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    return updatedResult.rows[0];
  });
}