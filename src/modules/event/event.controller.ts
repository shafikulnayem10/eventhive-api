import type { RequestHandler } from "express";
import { getAuthUser } from "../../middleware/auth.middleware";
import { sendResponse } from "../../utils/sendResponse";
import * as eventService from "./event.service";
import type { CreateEventBody, UpdateEventBody } from "./event.validation";

export const createEvent: RequestHandler = async (req, res) => {
  const body: CreateEventBody = req.body;
  const user = getAuthUser(req);
  const event = await eventService.createEvent(body, user.id);

  sendResponse(res, 201, "Event created successfully", event);
};

export const getEvents: RequestHandler = async (req, res) => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";
  const events = await eventService.getAllEvents(search);

  sendResponse(res, 200, "Events retrieved successfully", events);
};

export const getEventById: RequestHandler = async (req, res) => {
  const event = await eventService.getEventById(Number(req.params.id));

  sendResponse(res, 200, "Event retrieved successfully", event);
};

export const updateEvent: RequestHandler = async (req, res) => {
  const body: UpdateEventBody = req.body;
  const user = getAuthUser(req);
  const event = await eventService.updateEvent(Number(req.params.id), user.id, body);

  sendResponse(res, 200, "Event updated successfully", event);
};

export const deleteEvent: RequestHandler = async (req, res) => {
  const user = getAuthUser(req);
  await eventService.deleteEvent(Number(req.params.id), user.id);

  sendResponse(res, 200, "Event deleted successfully", null);
};