export interface SeatPriceConfig {
  basePrice: number;
  vipPrice: number;
  sweetboxPrice: number;
  seatConfig?: { vipRows: string[]; sweetboxRows: string[] } | null;
}

export interface PricedSeat {
  seatCode: string;
  seatType: 'standard' | 'vip' | 'couple';
  price: number;
}

export interface ComboCatalogRow {
  id: string;
  name: string;
  price: number;
}

export interface PricedCombo {
  comboId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface BookingQuote {
  seatItems: PricedSeat[];
  comboItems: PricedCombo[];
  seatTotal: number;
  comboTotal: number;
  subtotal: number;
  voucherCode: string | null;
  voucherDiscount: number;
  starsUsed: number;
  starsDiscount: number;
  totalAmount: number;
}
