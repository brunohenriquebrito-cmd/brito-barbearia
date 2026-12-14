import { useState } from 'react';
import { Scissors } from 'lucide-react';

interface SafeImageProps {
  src: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 bg-[#1B1A18] text-[#A8A29E] border border-white/10 p-6 ${className}`}
      >
        <Scissors className="w-7 h-7 text-[#C98A3A]" aria-hidden="true" />
        {fallbackTitle ? (
          <span className="text-xs font-medium tracking-wide text-center text-[#D6D3CD]">
            {fallbackTitle}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
