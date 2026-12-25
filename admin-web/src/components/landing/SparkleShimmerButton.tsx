import React from 'react';

interface SparkleShimmerButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: 'primary' | 'compact';
  className?: string;
  fullWidth?: boolean;
  type?: 'button' | 'submit';
  ariaLabel?: string;
}

const SparkleStar: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <path d="M12 0C12 6.627 17.373 12 24 12C17.373 12 12 17.373 12 24C12 17.373 6.627 12 0 12C6.627 12 12 6.627 12 0Z" />
  </svg>
);

export const SparkleShimmerButton: React.FC<SparkleShimmerButtonProps> = ({
  children,
  onClick,
  href,
  variant = 'primary',
  className = '',
  fullWidth = false,
  type = 'button',
  ariaLabel,
}) => {
  const isPrimary = variant === 'primary';

  const innerClasses = [
    'sparkle-shimmer-btn group relative inline-flex items-center justify-center gap-2.5 overflow-hidden isolate rounded-full',
    'bg-gradient-to-b from-[#151F33] via-[#0C1220] to-[#080C15] text-[#F8FAFC]',
    'border border-white/25',
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_8px_28px_-10px_rgba(34,184,216,0.42)]',
    isPrimary
      ? 'min-h-[54px] px-8 text-[15px] font-extrabold'
      : 'min-h-[44px] px-5 text-[13px] font-bold',
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {/* Dual diagonal gloss shimmer sweep (compositor-only transform) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
      >
        <span className="shimmer-beam shimmer-beam-primary" />
        <span className="shimmer-beam shimmer-beam-secondary" />
      </span>

      {/* Subtle inner luminous cyan top edge */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-l from-transparent via-[#38CBE8]/70 to-transparent"
      />

      <span className="relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap">
        {children}
      </span>
    </>
  );

  return (
    <span className={`relative inline-flex ${fullWidth ? 'w-full' : ''}`}>
      {/* Corner sparkle accents */}
      <SparkleStar
        className={`sparkle-star sparkle-star-1 absolute z-20 mix-blend-difference text-white ${
          isPrimary
            ? 'w-3.5 h-3.5 -top-1.5 -right-1'
            : 'w-2.5 h-2.5 -top-1 -right-0.5 opacity-80'
        }`}
      />
      {isPrimary ? (
        <SparkleStar className="sparkle-star sparkle-star-2 absolute z-20 w-3 h-3 -bottom-1 -left-0.5 mix-blend-difference text-[#A5F3FC]" />
      ) : null}

      {href ? (
        <a href={href} aria-label={ariaLabel} className={innerClasses}>
          {content}
        </a>
      ) : (
        <button
          type={type}
          onClick={onClick}
          aria-label={ariaLabel}
          className={innerClasses}
        >
          {content}
        </button>
      )}
    </span>
  );
};
