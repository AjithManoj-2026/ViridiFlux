import React, { useState } from 'react';
import { BrandMark } from './BrandMark';

interface FigureImageProps {
  src: string;
  alt: string;
  caption?: string;
  aspectClass?: string;
  imgClassName?: string;
  className?: string;
}

export const FigureImage: React.FC<FigureImageProps> = ({
  src,
  alt,
  caption,
  aspectClass = 'aspect-[4/3]',
  imgClassName = 'object-cover',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`m-0 flex flex-col ${className}`}>
      <div
        className={`relative w-full overflow-hidden rounded-md border border-line bg-surface ${aspectClass}`}
      >
        {!failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`h-full w-full ${imgClassName}`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-surface p-6 text-center">
            <BrandMark className="h-9 w-9 opacity-60" />
            <p className="max-w-xs text-xs text-ink-muted">{alt}</p>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs leading-relaxed text-ink-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};
