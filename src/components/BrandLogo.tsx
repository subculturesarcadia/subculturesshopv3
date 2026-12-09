import type { AestheticId } from '../domain/types';

interface BrandLogoProps {
  variant: AestheticId | 'parent';
  compact?: boolean;
}

/**
 * Editable vector/HTML brand wordmarks for SUBCULTURES.
 * Each aesthetic owns a distinct identity treatment while staying unmistakably SUBCULTURES.
 */
export function BrandLogo({ variant, compact = false }: BrandLogoProps) {
  if (variant === 'parent') {
    return (
      <span
        className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none ${
          compact ? 'text-lg' : 'text-2xl sm:text-3xl'
        }`}
        style={{ fontFamily: '"Cinzel", Georgia, serif', letterSpacing: '0.24em' }}
      >
        <span className="font-bold text-[#F5F0F7]">SUBCULTURES</span>
      </span>
    );
  }

  if (variant === 'y2k') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 select-none">
        <svg
          width={compact ? 16 : 20}
          height={compact ? 16 : 20}
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z"
            fill="#E30B7C"
            stroke="#FF9BD1"
            strokeWidth="1.2"
          />
        </svg>
        <span
          className={`${compact ? 'text-lg' : 'text-xl sm:text-2xl'} font-extrabold italic tracking-tight`}
          style={{
            fontFamily: '"Playfair Display", Georgia, serif',
            color: '#D40072',
            textShadow: '0 1px 0 #ffffff, 0 2px 8px rgba(212,0,114,0.22)',
          }}
        >
          Subcultures
        </span>
      </span>
    );
  }

  if (variant === 'alternative') {
    return (
      <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none">
        <svg
          width={compact ? 14 : 18}
          height={compact ? 14 : 18}
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
            fill="none"
            stroke="#D2CADB"
            strokeWidth="1.5"
          />
          <circle cx="12" cy="12" r="2.2" fill="#A61C42" />
        </svg>
        <span
          className={`${compact ? 'text-base' : 'text-lg sm:text-xl'} font-bold uppercase`}
          style={{
            fontFamily: '"Cinzel", Georgia, serif',
            letterSpacing: '0.2em',
            color: '#F2EDF6',
          }}
        >
          SUBCULTURES
        </span>
      </span>
    );
  }

  // Fairy identity
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 18 : 22}
        height={compact ? 18 : 22}
        viewBox="0 0 28 24"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M14 5v14M14 9.5C9.5 4.2 3.5 5.2 4 10.6c.4 3.8 4.8 4.4 10 1.4M14 9.5c4.5-5.3 10.5-4.3 10 1.1-.4 3.8-4.8 4.4-10 1.4"
          fill="rgba(127, 150, 110, 0.3)"
          stroke="#CFC5B1"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`${compact ? 'text-lg' : 'text-xl sm:text-2xl'} font-medium italic tracking-wide`}
        style={{
          fontFamily: '"Fraunces", Georgia, serif',
          color: '#EEE7D7',
        }}
      >
        Subcultures
      </span>
    </span>
  );
}
