import { MANDATORY_DISCLAIMER } from '../../types/editorial';
import type { DisclaimerBadgeConfig } from '../../types/studio';

interface RpgDisclaimerBadgeProps {
  config: DisclaimerBadgeConfig;
  /** Width in px of the rendered preview container (reference canvas width = 1080px) */
  previewScale?: number;
  className?: string;
}

/**
 * Reusable, non-removable compliance badge rendering the exact mandatory RPG disclaimer.
 * Position, colors, and legible mobile font size can be adjusted, but removal is forbidden.
 */
export function RpgDisclaimerBadge({
  config,
  previewScale = 0.32,
  className = '',
}: RpgDisclaimerBadgeProps) {
  const safeFont = Math.max(14, config.fontSize || 18);
  const computedPx = Math.max(7.5, Math.round(safeFont * previewScale * 10) / 10);

  const verticalClass =
    config.position === 'top-center' ? 'top-[2.5%]' : 'bottom-[2.5%]';
  const horizontalClass =
    config.position === 'bottom-left'
      ? 'left-[2.6%] justify-start'
      : config.position === 'bottom-right'
        ? 'right-[2.6%] justify-end'
        : 'left-1/2 -translate-x-1/2 justify-center';

  return (
    <div
      data-testid="rpg-disclaimer-badge"
      className={`pointer-events-none select-none absolute z-30 max-w-[94%] flex items-center ${verticalClass} ${horizontalClass} ${className}`}
    >
      <span
        className="font-sans font-semibold uppercase tracking-[0.06em] text-center leading-tight whitespace-nowrap"
        style={{
          color: config.textColor || '#F7F5F0',
          backgroundColor: config.backgroundColor || 'rgba(11,11,11,0.82)',
          fontSize: `${computedPx}px`,
          padding: `${Math.max(3, Math.round(computedPx * 0.55))}px ${Math.max(
            6,
            Math.round(computedPx * 1.1)
          )}px`,
        }}
      >
        {MANDATORY_DISCLAIMER}
      </span>
    </div>
  );
}
