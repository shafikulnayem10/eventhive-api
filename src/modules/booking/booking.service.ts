import { withTransaction } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { CreateBookingBody } from "./booking.validation";

const NUMERIC_OVERFLOW_CODE = "22003";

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