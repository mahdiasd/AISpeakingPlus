import { AppBackButton, GameText } from '@aispeaking/ui';
import { SUBSCRIPTION_SCREEN_TITLE } from '../SubscriptionContract.js';

export interface ModernSubscriptionHeaderProps {
  readonly onNavigateBack: () => void;
}

/**
 * Symmetrical RTL header: `AppBackButton` on the RTL start (top-right),
 * centered title, and a balanced spacer for true centering.
 */
export function ModernSubscriptionHeader({ onNavigateBack }: ModernSubscriptionHeaderProps) {
  return (
    <header className="subscription-topbar">
      <div className="subscription-topbar-inner">
        <div className="subscription-topbar-start">
          <AppBackButton onClick={onNavigateBack} />
        </div>

        <div className="subscription-topbar-title">
          <div className="subscription-title-pill ai-glass-surface">
            <GameText size={16} lineHeight={22} bold align="center">
              {SUBSCRIPTION_SCREEN_TITLE}
            </GameText>
          </div>
        </div>

        <div className="subscription-topbar-end">
          <div style={{ width: '38px', height: '38px' }} aria-hidden="true" />
        </div>
      </div>
    </header>
  );
}
