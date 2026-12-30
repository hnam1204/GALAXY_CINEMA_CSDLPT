type SeatLike = string | { id: string };
type SeatCollection = Set<string> | readonly SeatLike[];

export function getSweetboxPair(seatCode: string): [string, string] | null {
  const match = /^I(\d{1,2})$/i.exec(seatCode.trim());
  if (!match) return null;
  const column = Number(match[1]);
  if (!Number.isInteger(column) || column < 1 || column > 12) return null;
  const first = column % 2 === 0 ? column - 1 : column;
  return [`I${first}`, `I${first + 1}`];
}

export function hasIncompleteSweetboxPair(seats: readonly string[]): boolean {
  const selected = new Set(seats.map((seat) => seat.toUpperCase()));
  return seats.some((seat) => {
    const pair = getSweetboxPair(seat);
    return pair !== null && (!selected.has(pair[0]) || !selected.has(pair[1]));
  });
}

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
