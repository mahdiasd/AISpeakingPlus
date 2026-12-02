import type { ReactNode } from 'react';
import { GameText } from './GameText.js';

export interface InsetInfoCardProps {
  readonly icon: ReactNode;
  readonly iconColor: string;
  readonly badgeBg: string;
  readonly title: string;
  readonly body: string;
  readonly latinSubtext?: string | null;
}

export function InsetInfoCard({
  icon,
  iconColor,
  badgeBg,
  title,
  body,
  latinSubtext,
}: InsetInfoCardProps) {
  return (
    <div className="box-border flex w-full flex-col gap-2 rounded-2xl border border-[var(--game-stroke)] bg-[var(--game-panel-raised)] p-3.5">
      <div className="flex items-center gap-2.5">
        <div
          style={{ background: badgeBg, color: iconColor }}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
        >
          {icon}
        </div>
        <GameText size={13} bold color={iconColor}>
          {title}
        </GameText>
      </div>

      <GameText size={13} lineHeight={22} color="var(--game-text-primary)" align="justify">
        {body}
      </GameText>

      {latinSubtext ? (
        <div
          dir="ltr"
          style={{ unicodeBidi: 'isolate' }}
          className="box-border w-full rounded-lg bg-[var(--game-surface-item-bg)] px-2.5 py-1.5"
        >
          <GameText size={12} lineHeight={18} latin color="var(--game-text-secondary)">
            {latinSubtext}
          </GameText>
        </div>
      ) : null}
    </div>
  );
}
