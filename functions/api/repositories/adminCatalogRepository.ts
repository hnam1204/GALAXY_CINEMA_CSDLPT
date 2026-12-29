import { queryAll, queryFirst } from '../lib/db';
import { ApiError } from '../lib/response';

export interface AdminMovieItem {
  id: string;
  slug: string;
  name: string;
  age: string;
  duration: number;
  startDate: string;
  status: string;
}

export interface AdminVoucherItem {
  code: string;
  discountType: 'FIXED' | 'PERCENT';
  value: number;
  minOrder: number;
  maxUsage: number;
  usedCount: number;
  isActive: boolean;
}

export async function listAdminMovies(db: D1Database): Promise<AdminMovieItem[]> {
  const rows = await queryAll<{
    id: string;
    slug: string;
    name: string;
    age: string;
    duration: number;
    start_date: string;
    status: string;
  }>(db, 'SELECT id, slug, name, age, duration, start_date, status FROM movies ORDER BY created_at DESC');
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    age: r.age,
    duration: r.duration,
    startDate: r.start_date,
    status: r.status,
  }));
}

export async function createAdminMovie(
  db: D1Database,
  input: {
    slug: string;
    name: string;
    age: string;
    duration: number;
    startDate: string;
    status: 'showing' | 'comingSoon';
    imagePortrait: string;
    imageLandscape: string;
    description: string;
  },
): Promise<{ id: string; slug: string }> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO movies (id, slug, name, age, duration, start_date, status, image_portrait, image_landscape, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.slug,
      input.name,
      input.age,
      input.duration,
      input.startDate,
      input.status,
      input.imagePortrait,
      input.imageLandscape,
      input.description,
    )
    .run();
  return { id, slug: input.slug };
}

export async function createAdminShowtime(
  db: D1Database,
  input: {
    movieId: string;
    cinemaId: string;
    roomId?: string;
    showDate: string;
    showTime: string;
    format: string;
    basePrice: number;
    vipPrice: number;
    sweetboxPrice: number;
  },
): Promise<{ id: string }> {
  let roomId = input.roomId;
  if (!roomId) {
    const room = await queryFirst<{ id: string }>(
      db,
      'SELECT id FROM rooms WHERE cinema_id = ? LIMIT 1',
      input.cinemaId,
    );
    if (!room) throw new ApiError(400, 'ROOM_NOT_FOUND', 'Rạp chưa có phòng chiếu');
    roomId = room.id;
  }
  const id = `st-${crypto.randomUUID().slice(0, 8)}`;
  await db
    .prepare(
      `INSERT INTO showtimes (id, movie_id, cinema_id, room_id, show_date, show_time, format, base_price, vip_price, sweetbox_price, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN')`,
    )
    .bind(
      id,
      input.movieId,
      input.cinemaId,
      roomId,
      input.showDate,
      input.showTime,
      input.format,
      input.basePrice,
      input.vipPrice,
      input.sweetboxPrice,
    )
    .run();
  return { id };
}

export async function listAdminVouchers(db: D1Database): Promise<AdminVoucherItem[]> {
  const rows = await queryAll<{
    code: string;
    discount_type: 'FIXED' | 'PERCENT';
    value: number;
    min_order: number;
    max_usage: number;
    used_count: number;
    is_active: number;
  }>(db, 'SELECT code, discount_type, value, min_order, max_usage, used_count, is_active FROM vouchers ORDER BY code');
  return rows.map((r) => ({
    code: r.code,
    discountType: r.discount_type,
    value: r.value,
    minOrder: r.min_order,
    maxUsage: r.max_usage,
    usedCount: r.used_count,
    isActive: r.is_active === 1,
  }));
}

export async function createAdminVoucher(
  db: D1Database,
  input: { code: string; discountType: 'FIXED' | 'PERCENT'; value: number; minOrder: number; maxUsage: number },
): Promise<AdminVoucherItem> {
  const code = input.code.toUpperCase();
  await db
    .prepare(
      `INSERT INTO vouchers (code, discount_type, value, min_order, max_usage, used_count, is_active)
       VALUES (?, ?, ?, ?, ?, 0, 1)`,
    )
    .bind(code, input.discountType, input.value, input.minOrder, input.maxUsage)
    .run();
  return { ...input, code, usedCount: 0, isActive: true };
}

export async function toggleAdminVoucher(
  db: D1Database,
  code: string,
  isActive: boolean,
): Promise<{ code: string; isActive: boolean }> {
  const res = await db
    .prepare('UPDATE vouchers SET is_active = ? WHERE upper(code) = upper(?)')
    .bind(isActive ? 1 : 0, code)
    .run();
  if (!res.meta.changes) throw new ApiError(404, 'VOUCHER_NOT_FOUND', 'Không tìm thấy voucher');
  return { code: code.toUpperCase(), isActive };
}
