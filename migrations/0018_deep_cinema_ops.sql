-- Migration 0018: Deep Cinema Ops (Room seat config & maintenance seats, Voucher max_discount, Combo category & sort_order)

ALTER TABLE rooms ADD COLUMN seat_config_json TEXT NULL;
ALTER TABLE rooms ADD COLUMN disabled_seats_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE vouchers ADD COLUMN max_discount INTEGER NULL;
ALTER TABLE combos ADD COLUMN category TEXT NOT NULL DEFAULT 'COMBO';
ALTER TABLE combos ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
