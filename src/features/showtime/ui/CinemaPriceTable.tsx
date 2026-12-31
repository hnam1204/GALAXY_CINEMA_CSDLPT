import { useState } from 'react';
import { SectionHeading } from '@/shared/ui/SectionHeading';

const STANDARD_ROWS = [
  ['2D Phụ Đề — Ghế Thường (Hàng A – C)', '95.000 đ', '95.000 đ', 'Giá niêm yết toàn hệ thống'],
  ['2D Phụ Đề — Ghế VIP (Hàng D – H)', '115.000 đ', '115.000 đ', 'Vị trí trung tâm màn hình (+20.000 đ)'],
  ['2D Phụ Đề — Sweetbox (Hàng I, cặp 2 ghế)', '130.000 đ', '130.000 đ', '65.000 đ / ghế (bán theo cặp 2 ghế)'],
];

const SPECIAL_ROWS = [
  ['DOLBY VISION + ATMOS — Thường (A – C)', '125.000 đ', '125.000 đ', 'VIP: 145.000 đ · Sweetbox cặp: 160.000 đ'],
  ['IMAX 2D — Ghế Thường (Hàng A – C)', '145.000 đ', '145.000 đ', 'Màn hình IMAX siêu lớn'],
  ['IMAX 2D — Ghế VIP (Hàng D – H)', '165.000 đ', '165.000 đ', 'Trung tâm phòng chiếu IMAX (+20.000 đ)'],
  ['IMAX 2D — Sweetbox (Hàng I, cặp 2 ghế)', '180.000 đ', '180.000 đ', '90.000 đ / ghế (bán theo cặp 2 ghế)'],
];

export function CinemaPriceTable({ cinemaName }: { cinemaName: string }) {
  const [tab, setTab] = useState<'standard' | 'imax'>('standard');
  const rows = tab === 'standard' ? STANDARD_ROWS : SPECIAL_ROWS;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title={`BẢNG GIÁ VÉ ${cinemaName}`} />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('standard')}
            className={`rounded px-3.5 py-2 text-xs font-bold transition ${
              tab === 'standard'
                ? 'bg-[#034EA2] text-white'
                : 'border border-neutral-300 bg-white text-[#4A4A4A] hover:border-[#034EA2]'
            }`}
          >
            Giá vé 2D / Standard
          </button>
          <button
            type="button"
            onClick={() => setTab('imax')}
            className={`rounded px-3.5 py-2 text-xs font-bold transition ${
              tab === 'imax'
                ? 'bg-[#034EA2] text-white'
                : 'border border-neutral-300 bg-white text-[#4A4A4A] hover:border-[#034EA2]'
            }`}
          >
            Giá vé IMAX / Phòng đặc biệt
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#034EA2] text-white">
            <tr>
              <th className="px-4 py-3">Định dạng &amp; Hạng ghế</th>
              <th className="px-4 py-3">Ngày thường</th>
              <th className="px-4 py-3">Cuối tuần &amp; Lễ</th>
              <th className="px-4 py-3">Chi tiết áp dụng</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            {rows.map(([label, weekday, weekend, note]) => (
              <tr key={label}>
                <td className="px-4 py-3 font-semibold text-[#333333]">{label}</td>
                <td className="px-4 py-3 font-semibold text-[#034EA2]">{weekday}</td>
                <td className="px-4 py-3 font-semibold text-[#F58020]">{weekend}</td>
                <td className="px-4 py-3 text-neutral-600">{note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#777777]">
        * Bảng giá đồng bộ trực tiếp với hệ thống đặt vé trực tuyến. Ưu đãi U22 / CineG áp dụng thêm khi xuất trình Thẻ HSSV hoặc CCCD tại quầy.
      </p>
    </section>
  );
}
