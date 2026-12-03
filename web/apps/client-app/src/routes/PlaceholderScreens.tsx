import { useNavigate, useParams } from 'react-router-dom';
import { AppBackButton, GameButton, GameText, GlassPanel } from '@aispeaking/ui';

interface PlaceholderProps {
  readonly title: string;
  readonly description: string;
}

function FeaturePlaceholder({ title, description }: PlaceholderProps) {
  const navigate = useNavigate();

  return (
    <main
      dir="rtl"
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100dvh',
        padding: '16px',
        paddingTop: 'calc(16px + env(safe-area-inset-top, 0px))',
        paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
        background: 'var(--splash-bg)',
        boxSizing: 'border-box',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          maxWidth: '520px',
          width: '100%',
          margin: '0 auto 24px',
        }}
      >
        <AppBackButton onClick={() => navigate('/home')} />
        <GameText size={16} bold>
          {title}
        </GameText>
        <div style={{ width: '40px' }} aria-hidden="true" />
      </header>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <GlassPanel variant="solid" style={{ width: '100%', maxWidth: '420px' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
              padding: '24px',
            }}
          >
            <GameText size={20} bold align="center">
              {title}
            </GameText>
            <GameText size={14} color="var(--game-text-secondary)" align="center">
              {description}
            </GameText>
            <GameButton
              text="بازگشت به خانه"
              variant="glass"
              fullWidth
              onClick={() => navigate('/home', { replace: true })}
            />
          </div>
        </GlassPanel>
      </div>
    </main>
  );
}

export function StagesPlaceholderPage() {
  return (
    <FeaturePlaceholder
      title="فهرست همه مرحله‌ها"
      description="صفحه فهرست مرحله‌ها در فاز بعدی تکمیل می‌شود."
    />
  );
}

export function ProfilePlaceholderPage() {
  return (
    <FeaturePlaceholder
      title="پروفایل کاربری"
      description="صفحه پروفایل و تنظیمات در فاز بعدی تکمیل می‌شود."
    />
  );
}

export function PlacementTestPlaceholderPage() {
  return (
    <FeaturePlaceholder
      title="آزمون تعیین سطح"
      description="صفحه آزمون تعیین سطح در فاز بعدی تکمیل می‌شود."
    />
  );
}

export function SubscriptionPlaceholderPage() {
  return (
    <FeaturePlaceholder
      title="اشتراک پلاس"
      description="صفحه خرید و مدیریت اشتراک در فاز بعدی تکمیل می‌شود."
    />
  );
}

export function LeitnerPlaceholderPage() {
  return (
    <FeaturePlaceholder
      title="جعبه لایتنر"
      description="صفحه مرور فلش‌کارت‌های لایتنر در فاز بعدی تکمیل می‌شود."
    />
  );
}

export function ChatPlaceholderPage() {
  const { stageId } = useParams<{ stageId: string }>();
  return (
    <FeaturePlaceholder
      title="مکالمه مرحله"
      description={`گفتگو برای مرحله ${stageId ?? ''} در فاز بعدی تکمیل می‌شود.`}
    />
  );
}
