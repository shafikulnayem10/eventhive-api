import type { PoolClient } from "pg";
import { pool, withTransaction } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { CreateEventBody, UpdateEventBody } from "./event.validation";


export interface EventRecord {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRecord {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

interface EventWithOrganizerRow extends EventRecord {
  organizer_name: string;
  organizer_email: string;
}

const EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

export async function createEvent(
  input: CreateEventBody,
  organizerId: number,
): Promise<EventRecord> {
  const result = await pool.query<EventRecord>(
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
      organizerId,
    ],
  );

  return result.rows[0];
}

function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}

export async function getAllEvents(search: string): Promise<EventRecord[]> {
  if (search) {
    const result = await pool.query<EventRecord>(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [`%${escapeLikePattern(search)}%`],
    );

    return result.rows;
  }

  const result = await pool.query<EventRecord>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     ORDER BY created_at DESC, id DESC`,
  );

  return result.rows;
}

export async function getEventById(eventId: number): Promise<EventWithOrganizer> {
  const result = await pool.query<EventWithOrganizerRow>(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at,
            u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [eventId],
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
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
async function getOwnedEventForUpdate(
  client: PoolClient,
  eventId: number,
  userId: number,
): Promise<EventRecord> {
  const result = await client.query<EventRecord>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     WHERE id = $1
     FOR UPDATE`,
    [eventId],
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

export async function updateEvent(
  eventId: number,
  userId: number,
  input: UpdateEventBody,
): Promise<EventRecord> {
  return withTransaction(async (client) => {
    await getOwnedEventForUpdate(client, eventId, userId);

    const assignments: string[] = [];
    const values: Array<string | number> = [];

    const setColumn = (column: string, value: string | number): void => {
      values.push(value);
      assignments.push(`${column} = $${values.length}`);
    };

    if (input.title !== undefined) setColumn("title", input.title);
    if (input.description !== undefined) setColumn("description", input.description);
    if (input.category !== undefined) setColumn("category", input.category);
    if (input.date !== undefined) setColumn("date", input.date);
    if (input.location !== undefined) setColumn("location", input.location);
    if (input.price !== undefined) setColumn("price", input.price);

    if (input.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: string }>(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId],
      );
      const sold = Number(soldResult.rows[0].sold);
      const newAvailableSeats = input.total_seats - sold;

      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          `Total seats cannot be lower than the ${sold} tickets already sold`,
        );
      }

      setColumn("total_seats", input.total_seats);
      setColumn("available_seats", newAvailableSeats);
    }

    values.push(eventId);

    const result = await client.query<EventRecord>(
      `UPDATE events
       SET ${assignments.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING ${EVENT_COLUMNS}`,
      values,
    );

    return result.rows[0];
  });
}

export async function deleteEvent(eventId: number, userId: number): Promise<void> {
  await withTransaction(async (client) => {
    await getOwnedEventForUpdate(client, eventId, userId);

    const confirmed = await client.query(
      `SELECT 1
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'
       LIMIT 1`,
      [eventId],
    );

    if (confirmed.rowCount) {
      throw new AppError(400, "Cannot delete an event that has confirmed bookings");
    }

    await client.query("DELETE FROM events WHERE id = $1", [eventId]);
  });
}