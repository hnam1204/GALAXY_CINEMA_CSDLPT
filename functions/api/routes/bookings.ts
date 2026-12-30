import type { Hono } from 'hono';
import type { AppEnv } from '../lib/db';
import { registerBookingReadRoutes } from './bookingReadRoutes';
import { registerBookingWriteRoutes } from './bookingWriteRoutes';

export function registerBookingRoutes(app: Hono<AppEnv>): void {
  registerBookingReadRoutes(app);
  registerBookingWriteRoutes(app);
}
