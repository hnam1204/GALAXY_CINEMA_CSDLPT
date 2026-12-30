export function GStarBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#034ea2] to-[#023876] px-3 py-1.5 text-[11px] font-extrabold tracking-wide text-white shadow-xs transition hover:brightness-110">
      <svg
        viewBox="0 0 20 20"
        className="h-3.5 w-3.5 fill-[#f58020] shrink-0"
        aria-hidden="true"
      >
        <path d="M10 1.5l2.55 5.17 5.7.83-4.12 4.02.97 5.68L10 14.52l-5.1 2.68.97-5.68L1.75 7.5l5.7-.83L10 1.5z" />
      </svg>
      <span>G-STAR</span>
    </span>
  );
}
