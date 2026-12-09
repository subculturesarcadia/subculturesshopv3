import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function SafeImage({ src, alt, className = '', loading = 'lazy' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center p-6 text-center ${className}`}
        style={{
          backgroundColor: 'var(--bg-surface-alt)',
          color: 'var(--text-muted)',
        }}
      >
        <span className="text-xs tracking-wider uppercase opacity-80">SUBCULTURES</span>
        <span className="mt-1 text-xs opacity-70">{alt.slice(0, 64)}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
