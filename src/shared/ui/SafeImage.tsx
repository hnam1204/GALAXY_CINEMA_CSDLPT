import { useEffect, useState, type ImgHTMLAttributes } from 'react';

type SafeImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string;
  fallbackSrc?: string;
  kind?: 'poster' | 'banner';
};

export function SafeImage({
  src,
  fallbackSrc,
  kind = 'poster',
  loading = 'lazy',
  decoding = 'async',
  onError,
  ...props
}: SafeImageProps) {
  const fallback = fallbackSrc ?? (kind === 'banner' ? '/fallback-banner.svg' : '/fallback-poster.svg');
  const [currentSrc, setCurrentSrc] = useState(src || fallback);

  useEffect(() => setCurrentSrc(src || fallback), [src, fallback]);

  return (
    <img
      {...props}
      src={currentSrc}
      loading={loading}
      decoding={decoding}
      onError={(event) => {
        if (currentSrc !== fallback) setCurrentSrc(fallback);
        onError?.(event);
      }}
    />
  );
}
