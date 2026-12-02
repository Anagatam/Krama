import React, { useEffect, useRef, useState } from 'react';

interface SectionStatusLightProps {
  sectionId?: string;
  className?: string;
}

export const SectionStatusLight: React.FC<SectionStatusLightProps> = ({
  sectionId,
  className = '',
}) => {
  const [isReached, setIsReached] = useState(false);
  const selfRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = (sectionId ? document.getElementById(sectionId) : null) || selfRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsReached(entry.isIntersecting);
      },
      {
        root: null,
        rootMargin: sectionId ? '-5% 0px -20% 0px' : '0px 0px -25% 0px',
        threshold: 0.05,
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [sectionId]);

  return (
    <span
      ref={selfRef}
      className={`relative flex h-1.5 w-1.5 items-center justify-center shrink-0 ${className}`}
    >
      <span
        className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
          isReached ? 'bg-emerald-400' : 'bg-orange-400'
        }`}
      />
      <span
        className={`relative inline-flex rounded-full h-1.5 w-1.5 animate-pulse transition-colors duration-500 ${
          isReached ? 'bg-emerald-500' : 'bg-orange-500'
        }`}
      />
    </span>
  );
};
