import { ApiError } from './response';

export function assertSeatCodesExist(
  rows: string[],
  cols: number[],
  seats: string[],
  code = 'INVALID_SEAT_CODE',
): void {
  const validSeatCodes = new Set(rows.flatMap((row) => cols.map((col) => `${row}${col}`)));
  for (const seat of seats) {
    if (!validSeatCodes.has(seat)) {
      throw new ApiError(400, code, `Ghế ${seat} không tồn tại trong phòng chiếu`);
    }
  }
}
