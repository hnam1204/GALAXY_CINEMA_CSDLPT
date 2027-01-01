import { ADM_BTN_OUTLINE, formatNumberVN } from './kit';

interface AdminPaginationBarProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (next: number) => void;
}

export function AdminPaginationBar({ page, limit, total, onPageChange }: AdminPaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="adm-muted flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
      <span>
        Trang <strong className="text-[var(--adm-text)]">{formatNumberVN(page)}</strong> / <strong className="text-[var(--adm-text)]">{formatNumberVN(totalPages)}</strong> (Tổng <strong className="text-[var(--adm-text)]">{formatNumberVN(total)}</strong> bản ghi)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={`${ADM_BTN_OUTLINE} px-3 py-1.5`}
        >
          Trang trước
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={`${ADM_BTN_OUTLINE} px-3 py-1.5`}
        >
          Trang sau
        </button>
      </div>
    </div>
  );
}
