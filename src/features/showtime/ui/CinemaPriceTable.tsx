export function CinemaPriceTable({ cinemaName }: { cinemaName: string }) {
  return (
    <section>
      <h2 className="mb-4 text-base font-extrabold text-[#333333]">GIÁ VÉ {cinemaName}</h2>
      <div className="overflow-x-auto rounded-lg border border-neutral-200">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#034ea2] text-white">
            <tr>
              <th className="px-4 py-3">Đối tượng / Ngày</th>
              <th className="px-4 py-3">Trước 17:00</th>
              <th className="px-4 py-3">Sau 17:00</th>
              <th className="px-4 py-3">Ghế VIP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            <tr>
              <td className="px-4 py-3 font-semibold">Thứ 2, 4, 5</td>
              <td className="px-4 py-3">65.000 đ</td>
              <td className="px-4 py-3">75.000 đ</td>
              <td className="px-4 py-3">+10.000 đ</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-semibold">Happy Day (Thứ 3)</td>
              <td className="px-4 py-3">55.000 đ</td>
              <td className="px-4 py-3">55.000 đ</td>
              <td className="px-4 py-3">+5.000 đ</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-semibold">Thứ 6, 7, CN &amp; Lễ</td>
              <td className="px-4 py-3">85.000 đ</td>
              <td className="px-4 py-3">95.000 đ</td>
              <td className="px-4 py-3">+15.000 đ</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-semibold">Thành viên U22 / CineG</td>
              <td className="px-4 py-3">50.000 đ</td>
              <td className="px-4 py-3">55.000 đ</td>
              <td className="px-4 py-3">+10.000 đ</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
