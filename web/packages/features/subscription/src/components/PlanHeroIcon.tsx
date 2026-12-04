import { useId } from 'react';

export interface PlanHeroIconProps {
  readonly accentColor: string;
  readonly size?: number;
}

/**
 * Modern stylized 4-petal flower emblem with a soft radial glow,
 * mirroring the Compose `PlanHeroIcon` pricing-card hero.
 */
export function PlanHeroIcon({ accentColor, size = 46 }: PlanHeroIconProps) {
  const id = useId().replace(/[:]/g, '');
  const glowId = `plan-hero-glow-${id}`;
  const petalId = `plan-hero-petal-${id}`;
  const coreId = `plan-hero-core-${id}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.35" />
          <stop offset="45%" stopColor={accentColor} stopOpacity="0.12" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={petalId} cx="38%" cy="34%" r="75%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="55%" stopColor={accentColor} stopOpacity="0.92" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0.72" />
        </radialGradient>
        <radialGradient id={coreId} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="60%" stopColor={accentColor} stopOpacity="0.8" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="28" cy="28" r="26" fill={`url(#${glowId})`} />

      {/* 4 soft petals at 0 / 90 / 180 / 270 degrees */}
      <circle cx="28" cy="22" r="6.7" fill={`url(#${petalId})`} />
      <circle cx="28" cy="34" r="6.7" fill={`url(#${petalId})`} />
      <circle cx="22" cy="28" r="6.7" fill={`url(#${petalId})`} />
      <circle cx="34" cy="28" r="6.7" fill={`url(#${petalId})`} />

      {/* Diagonal connectors for a smooth clover blend */}
      <circle cx="23.8" cy="23.8" r="4.4" fill={accentColor} fillOpacity="0.85" />
      <circle cx="32.2" cy="23.8" r="4.4" fill={accentColor} fillOpacity="0.85" />
      <circle cx="23.8" cy="32.2" r="4.4" fill={accentColor} fillOpacity="0.85" />
      <circle cx="32.2" cy="32.2" r="4.4" fill={accentColor} fillOpacity="0.85" />

      {/* Radiant center core */}
      <circle cx="28" cy="28" r="4.2" fill={`url(#${coreId})`} />
    </svg>
  );
}
