interface SectionHeadingProps {
  title: string;
  className?: string;
}

export function SectionHeading({ title, className = '' }: SectionHeadingProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <span className="inline-block h-6 w-1 bg-[#034ea2] rounded-xs shrink-0" aria-hidden="true" />
      <h2 className="text-lg md:text-xl font-bold uppercase tracking-wide text-[#333333]">
        {title}
      </h2>
    </div>
  );
}
