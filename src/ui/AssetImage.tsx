import { useEffect, useState } from 'react';

interface Props {
  /** Candidate URLs, best first. */
  readonly urls: readonly string[];
  /** Rendered when no URL is available or all fail to load — never a broken image. */
  readonly fallback: React.ReactNode;
  readonly alt: string;
  readonly className?: string;
}

export function AssetImage({ urls, fallback, alt, className }: Props) {
  const [index, setIndex] = useState(0);
  const key = urls.join('|');
  useEffect(() => setIndex(0), [key]);
  const url = urls[index];
  if (!url) return <>{fallback}</>;
  return (
    <img
      className={className}
      src={url}
      alt={alt}
      draggable={false}
      onError={() => setIndex((i) => i + 1)}
    />
  );
}
