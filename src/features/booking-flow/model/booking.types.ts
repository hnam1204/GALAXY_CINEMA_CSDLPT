export interface Seat {
  id: string;
  row: string;
  col: number;
  type: 'standard' | 'vip' | 'couple';
  price: number;
}

export type PaymentMethod = 'sepay' | 'momo' | 'shopeepay' | 'zalopay' | 'vnpay';
