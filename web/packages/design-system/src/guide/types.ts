import type { ReactNode } from 'react';

export type GuideAlignment = 'auto' | 'top' | 'bottom';

/**
 * Represents a single step in a reusable spotlight feature tour.
 */
export interface GuideStep {
  readonly key: string;
  readonly title: string;
  readonly description: string;
  readonly icon?: ReactNode;
  readonly alignment?: GuideAlignment;
  readonly isCircle?: boolean;
  readonly cornerRadius?: number;
}
