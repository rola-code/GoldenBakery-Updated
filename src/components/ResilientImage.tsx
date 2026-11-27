import { useState } from 'react';
import { Croissant } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSubtitle,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-gradient-to-br from-[#F3F1EC] to-[#E7E3DA]"
        role="img"
        aria-label={alt}
      >
        <Croissant className="w-10 h-10 text-[#92400E]" strokeWidth={1.5} />
        <p className="font-display text-lg font-bold text-[#1C1917]">
          {fallbackTitle || alt}
        </p>
        {fallbackSubtitle && (
          <p className="text-xs sm:text-sm text-[#57534E]">{fallbackSubtitle}</p>
        )}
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
