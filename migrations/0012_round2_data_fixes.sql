-- Migration 0012: Round 2 data consistency fixes
-- 1. Ensure movies already released (start_date <= 2026-12-31) with active showtimes are marked 'showing'
UPDATE movies
SET status = 'showing'
WHERE status = 'comingSoon'
  AND (
    slug = 'avengers-doomsday'
    OR (
      start_date <= '2026-12-31 23:59:59'
      AND EXISTS (
        SELECT 1 FROM showtimes s
        WHERE s.movie_id = movies.id AND s.status = 'OPEN'
      )
    )
  );

-- 2. Enrich short cinema addresses with full street/mall details
UPDATE cinemas SET address = 'Tầng 3 & 4, TTTM AEON MALL Hà Đông, Dương Nội, Hà Đông, Hà Nội' WHERE id = 'glx-aeon-ha-dong';
UPDATE cinemas SET address = 'Tầng 5, TTTM Mipec Long Biên, Số 2 Long Biên 2, Ngọc Lâm, Long Biên, Hà Nội' WHERE id = 'glx-mipec';
UPDATE cinemas SET address = 'Tầng 3, Sense City Bến Tre, 26A Trần Quốc Tuấn, Phường 4, TP. Bến Tre' WHERE id = 'glx-ben-tre';
UPDATE cinemas SET address = 'Tầng 3, TTTM Coopmart, 71 Nguyễn Tất Thành, TP. Buôn Ma Thuột, Đắk Lắk' WHERE id = 'glx-buon-ma-thuot';
UPDATE cinemas SET address = 'Tầng 2, Sense City Cà Mau, 09 Trần Hưng Đạo, Phường 5, TP. Cà Mau' WHERE id = 'glx-ca-mau';
UPDATE cinemas SET address = 'Tầng 3, TTTM Vincom Plaza Hạ Long, Khu Cột Đồng Hồ, TP. Hạ Long, Quảng Ninh' WHERE id = 'glx-ha-long';
UPDATE cinemas SET address = 'Tầng 3, TTTM Nguyễn Kim, 01 Trần Hưng Đạo, TP. Long Xuyên, An Giang' WHERE id = 'glx-long-xuyen';
UPDATE cinemas SET address = 'Tầng 5, TTTM City Hub, 01 Lê Hồng Phong, TP. Vinh, Nghệ An' WHERE id = 'glx-vinh';
