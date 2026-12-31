-- Migration 0013: Round 3 brand copy, movie metadata, promo slug & cinema address polish

-- 1. Replace legacy brand mentions in movie descriptions
UPDATE movies
SET description = REPLACE(description, 'Galaxy Cinema', 'CINEMAVERSE')
WHERE description LIKE '%Galaxy Cinema%';

-- 2. Enrich David movie metadata (remove "Đang cập nhật" placeholders)
UPDATE movies
SET country = 'Mỹ',
    categories_json = '["Hoạt hình","Phiêu lưu","Gia đình"]',
    directors_json = '[{"name":"Phil Cunningham, Brent Dawes","avatar":""}]',
    actors_json = '[{"name":"Phil Wickham, Brandon Engman, Brian Stivale","avatar":""}]',
    description = '<p><strong>David: Cậu Bé Chăn Cừu</strong> là tác phẩm hoạt hình phiêu lưu sử thi đầy cảm xúc, kể về hành trình dũng cảm của chàng thiếu niên chăn cừu đối mặt thử thách khổng lồ bằng niềm tin và âm nhạc. Công chiếu với hình ảnh sắc nét và âm thanh sống động tại hệ thống rạp CINEMAVERSE.</p>'
WHERE slug = 'david';

-- 3. Align ShopeePay promotion slug with its title
UPDATE promotions
SET slug = 'voucher-shopeepay-giam-den-30k-danh-tang-cac-stars'
WHERE id = 'c159d12b-5446-4b46-aac0-2de90c0ab002';

-- 4. Enrich Galaxy Sala full street address
UPDATE cinemas
SET address = 'Tầng 3, TTTM Thiso Mall Sala, 10 Mai Chí Thọ, TP. Thủ Đức, TP.HCM'
WHERE id = 'glx-sala';
