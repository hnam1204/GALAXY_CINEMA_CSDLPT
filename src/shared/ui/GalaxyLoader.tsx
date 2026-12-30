export function GalaxyLoader() {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 py-12" role="status" aria-label="Đang tải">
      <div className="flex items-center gap-2">
        <span
          className="h-3 w-3 rounded-full bg-[#f58020]"
          style={{ animation: 'glx-bounce 1.1s infinite ease-in-out 0s' }}
        />
        <span
          className="h-3 w-3 rounded-full bg-[#034ea2]"
          style={{ animation: 'glx-bounce 1.1s infinite ease-in-out 0.16s' }}
        />
        <span
          className="h-3 w-3 rounded-full bg-[#f26b38]"
          style={{ animation: 'glx-bounce 1.1s infinite ease-in-out 0.32s' }}
        />
      </div>
      <span className="text-xs font-semibold text-neutral-400">CINEMAVERSE · Đang tải dữ liệu...</span>
    </div>
  );
}
