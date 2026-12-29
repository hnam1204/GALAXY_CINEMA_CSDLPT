type SeatLike = string | { id: string };
type SeatCollection = Set<string> | readonly SeatLike[];

function toSet(seats: SeatCollection) {
  if (seats instanceof Set) return seats;
  return new Set(seats.map((seat) => (typeof seat === 'string' ? seat : seat.id)));
}

export function hasOrphanSeat(
  rows: readonly string[],
  cols: readonly number[],
  soldSeats: SeatCollection,
  selectedSeats: SeatCollection,
): boolean {
  const occupied = new Set([...toSet(soldSeats), ...toSet(selectedSeats)]);

  return rows.some((row) => {
    let freeSegment: number[] = [];
    const segments: number[][] = [];

    for (const col of cols) {
      if (occupied.has(`${row}${col}`)) {
        if (freeSegment.length) segments.push(freeSegment);
        freeSegment = [];
      } else {
        freeSegment.push(col);
      }
    }
    if (freeSegment.length) segments.push(freeSegment);

    return segments.some((segment) => {
      if (segment.length !== 1) return false;
      const col = segment[0];
      return (
        col === cols[0] ||
        col === cols[cols.length - 1] ||
        occupied.has(`${row}${col - 1}`) ||
        occupied.has(`${row}${col + 1}`)
      );
    });
  });
}
