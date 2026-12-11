import type { Request, RequestHandler } from 'express';
import type { z } from 'zod';
import {
  UnauthorizedError,
  ValidationError,
} from '../../common/errors/domain-errors.js';
import { addSeatsInput, bookingInput, resourceId } from './booking-input.js';
import type { BookingService } from './booking-service.js';

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new ValidationError(result.error.issues[0].message);
  return result.data;
}

function authenticatedUserId(request: Request) {
  if (!request.user) throw new UnauthorizedError();
  return request.user.id;
}

export function bookEvent(service: BookingService): RequestHandler {
  return async (request, response) => {
    const userId = authenticatedUserId(request);
    const eventId = parse(resourceId, request.params.id);
    const { tickets } = parse(bookingInput, request.body);
    const booking = await service.book(eventId, userId, tickets);
    response.status(201).json(booking);
  };
}

export function addEventSeats(service: BookingService): RequestHandler {
  return async (request, response) => {
    const eventId = parse(resourceId, request.params.id);
    const { seats } = parse(addSeatsInput, request.body);
    response.json(await service.addSeats(eventId, seats));
  };
}

export function listMyBookings(service: BookingService): RequestHandler {
  return async (request, response) => {
    response.json(await service.listMine(authenticatedUserId(request)));
  };
}

export function cancelBooking(service: BookingService): RequestHandler {
  return async (request, response) => {
    const userId = authenticatedUserId(request);
    const bookingId = parse(resourceId, request.params.id);
    response.json(await service.cancel(bookingId, userId));
  };
}
