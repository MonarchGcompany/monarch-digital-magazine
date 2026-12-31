import { useState } from 'react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
  fit?: 'cover' | 'contain';
}

export function EditorialImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  fallbackTitle = 'MONARCH',
  loading = 'lazy',
  fit = 'cover',
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#EFECE5] via-[#E5E0D5] to-[#D6CEBE] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="border border-[#967B4F]/40 w-full h-full flex flex-col items-center justify-center px-4">
          <span className="font-serif text-xl tracking-[0.28em] text-[#0B0B0B]/80">
            MONARCH
          </span>
          <span className="mt-2 h-px w-10 bg-[#967B4F]/70" aria-hidden="true" />
          <span className="mt-2 text-[11px] tracking-[0.12em] text-[#66645E] max-w-[200px] truncate">
            {fallbackTitle}
          </span>
        </div>
      </div>
    );
  }

  if (fit === 'contain') {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <img
          src={src}
          alt={alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={`block w-auto max-w-full h-auto mx-auto object-contain ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EFECE5] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
