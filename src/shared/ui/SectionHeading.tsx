interface SectionHeadingProps {
  title: string;
  className?: string;
}

export function SectionHeading({ title, className = '' }: SectionHeadingProps) {
  return (
    <div className={`flex items-center ${className}`}>
      <span className="mr-2 inline-block h-6 border-l-4 border-[#034EA2] shrink-0" aria-hidden="true" />
      <h2 className="text-[20px] font-bold uppercase tracking-wide text-[#4A4A4A]">{title}</h2>
    </div>
  );
}
