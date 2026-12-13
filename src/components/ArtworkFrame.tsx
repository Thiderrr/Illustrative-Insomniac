import React from 'react';
import { Eye } from 'lucide-react';

interface ArtworkFrameProps {
  src?: string;
  alt: string;
  label?: string;
  aspect?: '4/3' | '1/1' | '16/10';
  priority?: boolean;
  watermarked?: boolean;
  className?: string;
}

function PlaceholderIllustration({ label }: { label: string }) {
  const lower = label.toLowerCase();
  const isChibi = lower.includes('chibi');
  const isScenic = lower.includes('scenic') || lower.includes('rooftop');
  const isSketch = lower.includes('sketch') || lower.includes('linework');

  return (
    <svg
      viewBox="0 0 400 300"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full opacity-80"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="ii-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DCE7F7" />
          <stop offset="55%" stopColor="#EBF2FC" />
          <stop offset="100%" stopColor="#C4D6F2" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#ii-sky)" />

      {/* Subtle studio grid / framing guides */}
      <circle cx="310" cy="65" r="36" fill="#FFFFFF" fillOpacity="0.55" />
      <circle cx="310" cy="65" r="24" fill="#B4C5E3" fillOpacity="0.35" />

      {isScenic ? (
        <>
          <path d="M0 220 L90 155 L175 195 L265 130 L400 205 L400 300 L0 300 Z" fill="#3167BE" fillOpacity="0.18" />
          <path d="M0 245 L120 195 L230 230 L330 175 L400 220 L400 300 L0 300 Z" fill="#0A0E9A" fillOpacity="0.16" />
        </>
      ) : isChibi ? (
        <>
          <circle cx="200" cy="128" r="48" fill="#FFFFFF" fillOpacity="0.7" stroke="#3167BE" strokeWidth="2.5" />
          <ellipse cx="200" cy="212" rx="34" ry="42" fill="#3167BE" fillOpacity="0.22" stroke="#3167BE" strokeWidth="2.5" />
        </>
      ) : (
        <>
          <circle
            cx="200"
            cy="118"
            r="44"
            fill={isSketch ? 'none' : '#FFFFFF'}
            fillOpacity={isSketch ? 0 : 0.65}
            stroke="#0A0E9A"
            strokeOpacity="0.45"
            strokeWidth={isSketch ? '2' : '2.5'}
            strokeDasharray={isSketch ? '6 4' : undefined}
          />
          <path
            d="M128 270 C134 195, 266 195, 272 270"
            fill={isSketch ? 'none' : '#3167BE'}
            fillOpacity={isSketch ? 0 : 0.2}
            stroke="#0A0E9A"
            strokeOpacity="0.45"
            strokeWidth={isSketch ? '2' : '2.5'}
            strokeDasharray={isSketch ? '6 4' : undefined}
          />
        </>
      )}
    </svg>
  );
}

export function ArtworkFrame({
  src,
  alt,
  label,
  aspect = '4/3',
  priority = false,
  watermarked = false,
  className = '',
}: ArtworkFrameProps) {
  const aspectClass =
    aspect === '1/1'
      ? 'aspect-square'
      : aspect === '16/10'
      ? 'aspect-[16/10]'
      : 'aspect-[4/3]';

  const isPlaceholder = !src || src.startsWith('placeholder:');
  const displayLabel =
    label || (src?.startsWith('placeholder:') ? src.slice('placeholder:'.length) : alt);

  return (
    <div
      role={isPlaceholder ? 'img' : undefined}
      aria-label={isPlaceholder ? alt : undefined}
      className={`relative w-full ${aspectClass} overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-soft)] bg-[#E5EDF8] select-none ${className}`}
    >
      {isPlaceholder ? (
        <>
          <PlaceholderIllustration label={displayLabel} />
          <div className="relative z-10 h-full w-full flex flex-col items-center justify-end p-3 text-center">
            <div className="rounded-lg bg-white/90 backdrop-blur-sm border border-[var(--color-soft)] px-3 py-1.5 shadow-sm max-w-[92%]">
              <p className="font-[var(--font-display)] text-xs sm:text-sm font-bold text-[var(--color-primary-deep)] leading-snug truncate">
                {displayLabel}
              </p>
              <p className="text-[10px] font-medium text-[var(--color-ink-muted)] inline-flex items-center gap-1">
                <Eye className="h-3 w-3" aria-hidden="true" />
                {watermarked ? 'Watermarked Client Preview' : 'Tier Sample Preview'}
              </p>
            </div>
          </div>
        </>
      ) : (
        <img
          src={src}
          alt={alt}
          width={800}
          height={aspect === '1/1' ? 800 : 600}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      )}

      {watermarked && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden"
        >
          <span className="-rotate-24 whitespace-nowrap rounded bg-white/45 px-4 py-1 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-[var(--color-primary-deep)]/65 border border-[var(--color-primary-deep)]/20">
            Illustrative Insomniac · Preview
          </span>
        </div>
      )}
    </div>
  );
}
