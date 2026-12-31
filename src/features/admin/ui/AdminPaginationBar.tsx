interface AdminPaginationBarProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (next: number) => void;
}

export function AdminPaginationBar({ page, limit, total, onPageChange }: AdminPaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
      <span>
        Trang <strong>{page}</strong> / <strong>{totalPages}</strong> (Tổng <strong>{total}</strong> bản ghi)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 font-semibold text-[#333333] hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Trang trước
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 font-semibold text-[#333333] hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Trang sau
        </button>
      </div>
    </div>
  );
}
