interface SectionHeadingProps {
  title: string;
  className?: string;
  as?: 'h1' | 'h2';
}

export function SectionHeading({ title, className = '', as = 'h2' }: SectionHeadingProps) {
  const HeadingTag = as;
  return (
    <div className={`flex items-center ${className}`}>
      <span className="mr-2 inline-block h-6 border-l-4 border-[#034EA2] shrink-0" aria-hidden="true" />
      <HeadingTag className="text-[20px] font-bold uppercase tracking-wide text-[#4A4A4A]">{title}</HeadingTag>
    </div>
  );
}
