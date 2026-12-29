interface AgeBadgeProps {
  age?: string;
}

export function AgeBadge({ age }: AgeBadgeProps) {
  if (!age || age === '0' || age === 'P') return null;
  const label = age.startsWith('T') || age === 'K' ? age : `T${age}`;
  return (
    <span className="inline-flex items-center justify-center rounded bg-[#f58020] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white shadow-xs">
      {label}
    </span>
  );
}
