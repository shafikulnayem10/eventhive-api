import type { RequestHandler } from "express";
import { getAuthUser } from "../../middleware/auth.middleware";
import { sendResponse } from "../../utils/sendResponse";
import * as bookingService from "./booking.service";
import type { CreateBookingBody } from "./booking.validation";

export const createBooking: RequestHandler = async (req, res) => {
  const body: CreateBookingBody = req.body;
  const user = getAuthUser(req);
  const booking = await bookingService.createBooking(body, user.id);

  sendResponse(res, 201, "Tickets booked successfully", booking);
};

export const getMyBookings: RequestHandler = async (req, res) => {
  const user = getAuthUser(req);
  const bookings = await bookingService.getUserBookings(user.id);

  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};


export const cancelBooking: RequestHandler = async (req, res) => {
  const user = getAuthUser(req);
  const booking = await bookingService.cancelBooking(Number(req.params.id), user.id);

  sendResponse(res, 200, "Booking cancelled successfully", booking);
};