interface BirthDateSelectProps {
  value: string;
  onChange: (value: string) => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1919 }, (_, idx) => String(CURRENT_YEAR - idx));
const MONTHS = Array.from({ length: 12 }, (_, idx) => String(idx + 1).padStart(2, '0'));
const DAYS = Array.from({ length: 31 }, (_, idx) => String(idx + 1).padStart(2, '0'));

function parseParts(value: string): { year: string; month: string; day: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? { year: match[1], month: match[2], day: match[3] } : { year: '', month: '', day: '' };
}

export function BirthDateSelect({ value, onChange }: BirthDateSelectProps) {
  const { year, month, day } = parseParts(value);

  const update = (next: { year: string; month: string; day: string }) => {
    if (next.year && next.month && next.day) {
      onChange(`${next.year}-${next.month}-${next.day}`);
    } else {
      onChange(`${next.year || '0000'}-${next.month || '00'}-${next.day || '00'}`);
    }
  };

  const selectClass =
    'w-full rounded border border-neutral-300 bg-white px-2.5 py-2 text-sm text-[#333333] outline-none focus:border-[#f58020]';

  return (
    <div className="grid grid-cols-3 gap-2">
      <select
        aria-label="Ngày sinh"
        value={day === '00' ? '' : day}
        onChange={(e) => update({ year: year === '0000' ? '' : year, month: month === '00' ? '' : month, day: e.target.value })}
        className={selectClass}
      >
        <option value="">Ngày</option>
        {DAYS.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
      <select
        aria-label="Tháng sinh"
        value={month === '00' ? '' : month}
        onChange={(e) => update({ year: year === '0000' ? '' : year, month: e.target.value, day: day === '00' ? '' : day })}
        className={selectClass}
      >
        <option value="">Tháng</option>
        {MONTHS.map((m) => (
          <option key={m} value={m}>
            Tháng {Number(m)}
          </option>
        ))}
      </select>
      <select
        aria-label="Năm sinh"
        value={year === '0000' ? '' : year}
        onChange={(e) => update({ year: e.target.value, month: month === '00' ? '' : month, day: day === '00' ? '' : day })}
        className={selectClass}
      >
        <option value="">Năm</option>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}
