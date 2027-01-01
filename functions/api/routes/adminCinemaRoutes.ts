import type { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../lib/db';
import { enforceAuthRateLimit } from '../lib/rateLimit';
import { success } from '../lib/response';
import { requireAuth, requireRole } from '../middleware/auth';
import {
  createAdminCinema,
  createAdminRoom,
  listAdminCinemaRooms,
  listAdminCinemas,
  updateAdminCinema,
  updateAdminRoom,
} from '../repositories/adminCinemaRepository';
import { updateAdminRoomSeatMap } from '../repositories/adminRoomSeatMapRepository';
import { getAuditActorMeta, parseJson } from './adminRouteShared';

const createCinemaSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(160),
  region: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(300),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  isActive: z.boolean().default(true),
});

const updateCinemaSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  region: z.string().trim().min(2).max(80).optional(),
  address: z.string().trim().min(5).max(300).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  isActive: z.boolean().optional(),
});

const roomFormatEnum = z.enum(['2D', '2D Phụ Đề', 'IMAX', '4DX', 'Dolby Atmos', 'DOLBY VISION + ATMOS 2D Phụ Đề']);

const createRoomSchema = z.object({
  cinemaId: z.string().trim().min(1).max(128),
  name: z.string().trim().min(2).max(80),
  format: roomFormatEnum.default('2D'),
  rowsCount: z.number().int().min(4).max(14).default(9),
  colsCount: z.number().int().min(6).max(16).default(10),
});

const updateRoomSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  format: roomFormatEnum.optional(),
  rowsCount: z.number().int().min(4).max(14).optional(),
  colsCount: z.number().int().min(6).max(16).optional(),
});

const seatMapPatchSchema = z.object({
  disabledSeats: z.array(z.string().trim().regex(/^[A-Z]\d{1,2}$/)).max(200).optional(),
  seatConfig: z.object({
    vipRows: z.array(z.string().trim().regex(/^[A-Z]$/)).max(14),
    sweetboxRows: z.array(z.string().trim().regex(/^[A-Z]$/)).max(14),
  }).nullable().optional(),
});

export function registerAdminCinemaRoutes(app: Hono<AppEnv>) {
  const adminOnly = [requireAuth, requireRole(['ADMIN'])] as const;

  app.get('/admin/cinemas', ...adminOnly, async (context) => success(context, await listAdminCinemas(context.env.DB)));

  app.post('/admin/cinemas', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, createCinemaSchema);
    return success(context, await createAdminCinema(context.env.DB, input, audit), undefined, 201);
  });

  app.patch('/admin/cinemas/:id', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, updateCinemaSchema);
    return success(context, await updateAdminCinema(context.env.DB, context.req.param('id'), input, audit));
  });

  app.get('/admin/cinemas/:cinemaId/rooms', ...adminOnly, async (context) => (
    success(context, await listAdminCinemaRooms(context.env.DB, context.req.param('cinemaId')))
  ));

  app.post('/admin/rooms', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, createRoomSchema);
    return success(context, await createAdminRoom(context.env.DB, input, audit), undefined, 201);
  });

  app.patch('/admin/rooms/:id', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, updateRoomSchema);
    return success(context, await updateAdminRoom(context.env.DB, context.req.param('id'), input, audit));
  });

  app.patch('/admin/rooms/:id/seat-map', ...adminOnly, async (context) => {
    const audit = getAuditActorMeta(context);
    await enforceAuthRateLimit(context.env.DB, `admin-catalog:${audit.actorUserId}`, 60, 15);
    const input = await parseJson(context.req.raw, seatMapPatchSchema);
    return success(context, await updateAdminRoomSeatMap(context.env.DB, context.req.param('id'), input, audit));
  });
}
