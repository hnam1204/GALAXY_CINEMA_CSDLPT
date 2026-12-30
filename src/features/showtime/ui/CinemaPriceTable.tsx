import { useState } from 'react';
import { SectionHeading } from '@/shared/ui/SectionHeading';

const STANDARD_ROWS = [
  ['Thứ 2, 4, 5 (Ngày thường)', '65.000 đ', '75.000 đ', '+10.000 đ'],
  ['Thứ 3 (Happy Day)', '55.000 đ', '55.000 đ', '+5.000 đ'],
  ['Thứ 6, 7, CN & Ngày Lễ', '85.000 đ', '95.000 đ', '+15.000 đ'],
  ['Thành viên U22 / CineG', '45.000 đ', '55.000 đ', '+10.000 đ'],
];

const SPECIAL_ROWS = [
  ['IMAX 2D — Thứ 2, 4, 5', '135.000 đ', '145.000 đ', '+20.000 đ'],
  ['IMAX 2D — Happy Day (Thứ 3)', '115.000 đ', '115.000 đ', '+15.000 đ'],
  ['IMAX 2D — Thứ 6, 7, CN & Lễ', '155.000 đ', '165.000 đ', '+25.000 đ'],
  ['DOLBY VISION + ATMOS / LAGOM', '115.000 đ', '125.000 đ', '+20.000 đ'],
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
              <th className="px-4 py-3">Đối tượng / Ngày chiếu</th>
              <th className="px-4 py-3">Trước 17:00</th>
              <th className="px-4 py-3">Sau 17:00</th>
              <th className="px-4 py-3">Phụ thu VIP / Sweetbox</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            {rows.map(([label, before, after, vip]) => (
              <tr key={label}>
                <td className="px-4 py-3 font-semibold text-[#333333]">{label}</td>
                <td className="px-4 py-3">{before}</td>
                <td className="px-4 py-3">{after}</td>
                <td className="px-4 py-3 font-semibold text-[#F58020]">{vip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#777777]">
        * Giá vé U22 áp dụng tại quầy khi xuất trình Thẻ HSSV hoặc CCCD (từ 22 tuổi trở xuống).
      </p>
    </section>
  );
}
