import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SetHasSeenIntroVideoUseCase } from '@aispeaking/domain';
import { IntroScreen } from '../IntroScreen.js';
import { useIntroController } from '../useIntroController.js';
import type { IntroEffect, IntroEntrySource } from '../introContract.js';

function TestIntroHarness({
  source,
  setHasSeenIntroVideoUseCase,
  onEffect,
}: {
  source: IntroEntrySource;
  setHasSeenIntroVideoUseCase: SetHasSeenIntroVideoUseCase;
  onEffect: (effect: IntroEffect) => void;
}) {
  const { uiState, processIntent } = useIntroController({
    source,
    setHasSeenIntroVideoUseCase,
    onEffect,
  });

  return <IntroScreen uiState={uiState} onIntent={processIntent} />;
}

describe('IntroScreen & useIntroController', () => {
  it('shows skip buttons and hides back button when entered from splash', () => {
    const setSeen = { execute: vi.fn() } as unknown as SetHasSeenIntroVideoUseCase;
    const onEffect = vi.fn();

    render(
      <TestIntroHarness
        source="splash"
        setHasSeenIntroVideoUseCase={setSeen}
        onEffect={onEffect}
      />,
    );

    expect(screen.getByText('داستان بازی')).toBeInTheDocument();
    expect(screen.getByText('رد کردن')).toBeInTheDocument();
    expect(screen.queryByText('ورود مستقیم به مراحل')).not.toBeInTheDocument();
    expect(screen.getByText('تماشای داستان بازی')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'بازگشت' })).not.toBeInTheDocument();
  });

  it('shows back button and hides skip buttons when entered from profile', () => {
    const setSeen = { execute: vi.fn() } as unknown as SetHasSeenIntroVideoUseCase;
    const onEffect = vi.fn();

    render(
      <TestIntroHarness
        source="profile"
        setHasSeenIntroVideoUseCase={setSeen}
        onEffect={onEffect}
      />,
    );

    expect(screen.getByRole('button', { name: 'بازگشت' })).toBeInTheDocument();
    expect(screen.queryByText('رد کردن')).not.toBeInTheDocument();
    expect(screen.queryByText('ورود مستقیم به مراحل')).not.toBeInTheDocument();
    expect(screen.getByText('تماشای داستان بازی')).toBeInTheDocument();
  });

  it('persists SetHasSeenIntroVideoUseCase(true) immediately when playback starts', () => {
    const setSeen = { execute: vi.fn() } as unknown as SetHasSeenIntroVideoUseCase;
    const onEffect = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    render(
      <TestIntroHarness
        source="splash"
        setHasSeenIntroVideoUseCase={setSeen}
        onEffect={onEffect}
      />,
    );

    fireEvent.click(screen.getByText('تماشای داستان بازی'));

    expect(setSeen.execute).toHaveBeenCalledWith(true);
    expect(screen.getByText('در حال پخش داستان بازی...')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'پخش ویدیوی معرفی' })).toBeInTheDocument();
  });

  it('falls back to muted playback and shows unmute hint when autoplay with sound is blocked', async () => {
    const setSeen = { execute: vi.fn() } as unknown as SetHasSeenIntroVideoUseCase;
    const onEffect = vi.fn();
    const playMock = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockRejectedValueOnce(new Error('NotAllowedError'))
      .mockResolvedValueOnce(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    render(
      <TestIntroHarness
        source="splash"
        setHasSeenIntroVideoUseCase={setSeen}
        onEffect={onEffect}
      />,
    );

    fireEvent.click(screen.getByText('تماشای داستان بازی'));

    expect(await screen.findByText('🔊 برای شنیدن صدا لمس کنید')).toBeInTheDocument();
    expect(playMock).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'وصل صدا' })).toBeInTheDocument();
  });

  it('navigates to main when skipping from splash and navigates back when clicking back from profile', () => {
    const setSeen = { execute: vi.fn() } as unknown as SetHasSeenIntroVideoUseCase;
    const onEffect = vi.fn();

    const { unmount } = render(
      <TestIntroHarness
        source="splash"
        setHasSeenIntroVideoUseCase={setSeen}
        onEffect={onEffect}
      />,
    );
    fireEvent.click(screen.getByText('رد کردن'));
    expect(setSeen.execute).toHaveBeenCalledWith(true);
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN' });

    unmount();
    onEffect.mockClear();

    render(
      <TestIntroHarness
        source="profile"
        setHasSeenIntroVideoUseCase={setSeen}
        onEffect={onEffect}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'بازگشت' }));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });
  });

  it('navigates to main when clicking skip during video playback without reverting to briefing', () => {
    const setSeen = { execute: vi.fn() } as unknown as SetHasSeenIntroVideoUseCase;
    const onEffect = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    render(
      <TestIntroHarness
        source="splash"
        setHasSeenIntroVideoUseCase={setSeen}
        onEffect={onEffect}
      />,
    );

    fireEvent.click(screen.getByText('تماشای داستان بازی'));
    fireEvent.click(screen.getByText('رد کردن ›'));
    fireEvent.click(screen.getByText('رد کردن ›'));

    expect(setSeen.execute).toHaveBeenCalledWith(true);
    expect(onEffect).toHaveBeenCalledTimes(1);
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN' });
    expect(screen.queryByText('تماشای داستان بازی')).not.toBeInTheDocument();
  });

  it('navigates to main once when video ends without reverting to briefing', () => {
    const setSeen = { execute: vi.fn() } as unknown as SetHasSeenIntroVideoUseCase;
    const onEffect = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    const { container } = render(
      <TestIntroHarness
        source="splash"
        setHasSeenIntroVideoUseCase={setSeen}
        onEffect={onEffect}
      />,
    );

    fireEvent.click(screen.getByText('تماشای داستان بازی'));
    const video = container.querySelector('video');
    expect(video).not.toBeNull();
    fireEvent.ended(video!);
    fireEvent.error(video!);

    expect(setSeen.execute).toHaveBeenCalledWith(true);
    expect(onEffect).toHaveBeenCalledTimes(1);
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN' });
    expect(screen.queryByText('تماشای داستان بازی')).not.toBeInTheDocument();
  });
});
