import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  /** "full" incluye el bloque RESTOBAR · EST.2024 del logo original */
  variant?: 'full' | 'wordmark';
  title?: string;
}

/**
 * Marca BARZUO en SVG: rojo sangre con la Z en hueso, y el bloque inferior
 * "RESTOBAR / EST.2024" del logotipo. Al ser vectorial escala sin pérdida en
 * navbar, hero, favicon y pantallas internas.
 */
export function Logo({ className, variant = 'full', title = 'BARZUO Restobar' }: LogoProps) {
  const height = variant === 'full' ? 132 : 78;

  return (
    <svg
      viewBox={`0 0 520 ${height}`}
      role="img"
      aria-label={title}
      className={cn('block h-auto max-w-full', className)}
    >
      <title>{title}</title>
      <g fontFamily="var(--font-display), Georgia, serif" fontWeight={900}>
        <text
          x="260"
          y="62"
          textAnchor="middle"
          fontSize="76"
          letterSpacing="1"
          fill="#b31226"
        >
          BAR
          <tspan fill="#f4f1ec" fontSize="88" dy="4">
            Z
          </tspan>
          <tspan dy="-4">UO</tspan>
        </text>
      </g>

      {variant === 'full' && (
        <g>
          <line x1="40" y1="94" x2="150" y2="94" stroke="#f4f1ec" strokeWidth="3" />
          <line x1="370" y1="94" x2="480" y2="94" stroke="#f4f1ec" strokeWidth="3" />
          <text
            x="260"
            y="102"
            textAnchor="middle"
            fontFamily="var(--font-cond), Arial Narrow, sans-serif"
            fontSize="30"
            letterSpacing="9"
            fill="#f4f1ec"
          >
            RESTOBAR
          </text>
          <text
            x="260"
            y="128"
            textAnchor="middle"
            fontFamily="var(--font-cond), Arial Narrow, sans-serif"
            fontSize="16"
            letterSpacing="6"
            fill="#b31226"
          >
            EST.2024
          </text>
        </g>
      )}
    </svg>
  );
}

/** Isotipo compacto para avatares, favicon y cabeceras internas del POS/KDS. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label="BARZUO" className={cn('block max-w-full', className)}>
      <title>BARZUO</title>
      <rect width="64" height="64" rx="14" fill="#0a0a0c" />
      <rect x="1" y="1" width="62" height="62" rx="13" fill="none" stroke="#b31226" strokeWidth="1.5" />
      <text
        x="32"
        y="45"
        textAnchor="middle"
        fontFamily="var(--font-display), Georgia, serif"
        fontWeight="900"
        fontSize="40"
        fill="#f4f1ec"
      >
        Z
      </text>
    </svg>
  );
}
