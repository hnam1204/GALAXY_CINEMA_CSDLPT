interface AgeBadgeProps {
  age?: string;
}

export function AgeBadge({ age }: AgeBadgeProps) {
  if (!age || age === '0' || age === 'P') return null;
  const label = age.startsWith('T') || age === 'K' ? age : `T${age}`;
  return (
    <span className="inline-flex h-[28px] min-w-[38px] items-center justify-center rounded bg-[#F58020] px-1.5 text-[14px] font-bold leading-none text-white shadow-xs">
      {label}
    </span>
  );
}
