import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { LeitnerCard, LeitnerStats } from '@aispeaking/domain/models/leitner';
import { LeitnerScreen } from '../LeitnerScreen.js';
import type { LeitnerIntent, LeitnerUiState } from '../LeitnerContract.js';

function makeCard(overrides: Partial<LeitnerCard> = {}): LeitnerCard {
  return {
    id: 'card-1',
    userId: 'user-1',
    lexiconId: null,
    customWord: 'perseverance',
    customMeaning: 'پشتکار',
    customExample: null,
    customAudioUrl: null,
    boxNumber: 1,
    reviewCount: 0,
    lastReviewedAt: null,
    nextReviewAt: '2026-12-03T00:00:00Z',
    createdAt: '2026-12-03T00:00:00Z',
    headword: 'perseverance',
    phonetic: '/ˌpɜːsəˈvɪərəns/',
    partOfSpeech: 'noun',
    meaningFa: 'پشتکار و استقامت',
    exampleEn: 'Success requires perseverance.',
    exampleFa: null,
    audioUrl: null,
    ...overrides,
  };
}

function makeStats(overrides: Partial<LeitnerStats> = {}): LeitnerStats {
  return { totalCards: 0, dueCards: 0, boxCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, ...overrides };
}

function makeState(overrides: Partial<LeitnerUiState> = {}): LeitnerUiState {
  return {
    isGuest: false,
    isLoading: false,
    isRefreshing: false,
    isMutating: false,
    stats: makeStats(),
    cards: [],
    activeFilter: 'due',
    errorMessage: null,
    mutationError: null,
    selectedCardId: null,
    showAddSheet: false,
    isLookingUp: false,
    lookupError: null,
    lookupEntry: null,
    addError: null,
    reminder: { reminderTime: '20:00', enabled: true },
    showReminderSheet: false,
    reminderError: null,
    reviewQueueIds: [],
    reviewIndex: 0,
    reviewRevealed: false,
    reviewPromoted: 0,
    reviewDemoted: 0,
    reviewFinished: false,
    isReviewOpen: false,
    showGuide: false,
    guideStepIndex: 0,
    ...overrides,
  };
}

function renderScreen(overrides: Partial<LeitnerUiState> = {}) {
  const onIntent = vi.fn<(intent: LeitnerIntent) => void>();
  render(<LeitnerScreen uiState={makeState(overrides)} onIntent={onIntent} />);
  return { onIntent };
}

describe('LeitnerScreen', () => {
  it('renders the guest prompt and never shows the deck for guests', () => {
    const { onIntent } = renderScreen({ isGuest: true });

    expect(screen.getByText(/برای ساخت فلش‌کارت/)).toBeInTheDocument();
    expect(screen.queryByText('کل کارت‌ها')).toBeNull();
    expect(screen.queryByTestId('leitner-tab-all')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'ورود / ثبت‌نام' }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'LOGIN_CLICKED' });
  });

  it('renders the sticky RTL header with the centered title', () => {
    renderScreen();
    expect(screen.getAllByText('جعبه لایتنر').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'بازگشت' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تنظیم یادآور روزانه' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'افزودن کارت جدید' })).toBeInTheDocument();
  });

  it('renders the stats strip, box tabs with live counts and the card grid', () => {
    const cards = [
      makeCard({ id: 'a', headword: 'perseverance', boxNumber: 1 }),
      makeCard({ id: 'b', headword: 'resilient', boxNumber: 2, nextReviewAt: '2026-12-30T00:00:00Z' }),
    ];
    renderScreen({
      stats: makeStats({ totalCards: 2, dueCards: 1, boxCounts: { 1: 1, 2: 1 } }),
      cards,
    });

    expect(screen.getByText('کل کارت‌ها')).toBeInTheDocument();
    expect(screen.queryByTestId('leitner-tab-all')).toBeNull();
    expect(screen.getByTestId('leitner-tab-due')).toHaveTextContent('آماده مرور');
    expect(screen.getByTestId('leitner-tab-2')).toHaveTextContent('جعبه ۲');

    // Due tab is active by default, so due cards render and non-due cards stay hidden until box 2 is selected.
    const tile = screen.getByRole('button', { name: /perseverance/ });
    expect(tile).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /resilient/ })).toBeNull();
    const reviewBtn = screen.getByRole('button', { name: /شروع مرور امروز/ });
    expect(reviewBtn).toHaveTextContent('شروع مرور امروز (۱)');
    expect(reviewBtn).toBeEnabled();
    expect(reviewBtn.querySelector('svg')).not.toBeNull();
  });

  it('hides the floating review button when no cards are due', () => {
    const cards = [
      makeCard({ id: 'b', headword: 'resilient', boxNumber: 2, nextReviewAt: '2026-12-30T00:00:00Z' }),
    ];
    renderScreen({
      stats: makeStats({ totalCards: 1, dueCards: 0, boxCounts: { 2: 1 } }),
      cards,
    });

    expect(screen.queryByRole('button', { name: /شروع مرور امروز/ })).toBeNull();
  });

  it('filters the deck when a box tab is selected', () => {
    const cards = [
      makeCard({ id: 'a', headword: 'perseverance', boxNumber: 1 }),
      makeCard({ id: 'b', headword: 'resilient', boxNumber: 2 }),
    ];
    const { onIntent } = renderScreen({ cards });

    fireEvent.click(screen.getByTestId('leitner-tab-2'));
    expect(onIntent).toHaveBeenCalledWith({ type: 'FILTER_CHANGED', filter: 2 });
  });

  it('opens a card detail modal, flips it and deletes the card', () => {
    const card = makeCard({ id: 'card-1' });
    const { onIntent } = renderScreen({ cards: [card], selectedCardId: 'card-1' });

    expect(screen.getByTestId('leitner-detail-modal')).toBeInTheDocument();

    // Flip to the Persian side via the bottom button or card
    fireEvent.click(screen.getByRole('button', { name: 'نمایش معنی و مثال' }));
    expect(screen.getByRole('button', { name: 'نمایش واژه انگلیسی' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'نمایش روی کارت' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /حذف کارت/ }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'DELETE_CARD', cardId: 'card-1' });
  });

  it('dispatches CARD_OPENED when a grid tile is tapped', () => {
    const { onIntent } = renderScreen({ cards: [makeCard({ id: 'card-9', headword: 'curiosity' })] });

    fireEvent.click(screen.getByRole('button', { name: /curiosity/ }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'CARD_OPENED', cardId: 'card-9' });
  });

  it('triggers dictionary lookup when an English word or sentence is entered and button is clicked', () => {
    const { onIntent } = renderScreen({ showAddSheet: true });

    expect(screen.getByTestId('leitner-add-sheet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'انصراف' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'بستن' }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'ADD_CARD_DISMISSED' });

    const lookupBtn = screen.getByRole('button', { name: 'مشاهده معنی و مثال' });
    expect(lookupBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText('واژه، اصطلاح یا جمله انگلیسی'), {
      target: { value: 'serendipity' },
    });
    expect(lookupBtn).toBeEnabled();

    fireEvent.click(lookupBtn);
    expect(onIntent).toHaveBeenCalledWith({
      type: 'LOOKUP_WORD',
      query: 'serendipity',
    });
  });

  it('renders dictionary preview and lets the user add the looked-up entry to Leitner', () => {
    const { onIntent } = renderScreen({
      showAddSheet: true,
      lookupEntry: {
        id: 'lex-42',
        headword: 'serendipity',
        phonetic: "/ˌsɛrənˈdɪpɪti/",
        partOfSpeech: 'noun',
        contextMeaningFa: 'خوش‌اقبالی غیرمنتظره',
        otherMeaningsFa: ['توفیق اجباری'],
        definitionEn: 'Finding good things by chance.',
        sampleSentenceEn: 'Meeting her was pure serendipity.',
        sampleSentenceFa: 'ملاقات با او یک خوش‌اقبالی محض بود.',
        audioUrl: '/audio_cache/words/lex-42.mp3',
      },
    });

    expect(screen.getByTestId('leitner-lookup-preview')).toBeInTheDocument();
    expect(screen.getByText('خوش‌اقبالی غیرمنتظره')).toBeInTheDocument();
    expect(screen.getByText('Meeting her was pure serendipity.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'افزودن به لایتنر' }));
    expect(onIntent).toHaveBeenCalledWith({
      type: 'ADD_LEXICON_CARD',
      lexiconId: 'lex-42',
    });
  });

  it('shows a Persian lookup or add error inside the sheet', () => {
    renderScreen({ showAddSheet: true, lookupError: 'عبارت واردشده معتبر نیست.' });
    expect(screen.getByRole('alert')).toHaveTextContent('عبارت واردشده معتبر نیست.');
  });

  it('adjusts the reminder via the stepper and saves the new time', () => {
    const { onIntent } = renderScreen({ showReminderSheet: true });

    expect(screen.getByTestId('leitner-reminder-sheet')).toBeInTheDocument();
    // Preview starts at the stored ۲۰:۰۰ with Persian digits.
    expect(screen.getByText('۲۰:۰۰')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'افزایش ساعت' }));
    expect(screen.getByText('۲۱:۰۰')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره ساعت یادآور' }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'REMINDER_SAVED', hour: 21, minute: 0, enabled: true });
  });

  it('toggles the reminder enable switch', () => {
    renderScreen({ showReminderSheet: true, reminder: { reminderTime: '20:00', enabled: true } });
    const toggle = screen.getByTestId('leitner-reminder-toggle');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  it('runs the review session and answers cards', () => {
    const card = makeCard({ id: 'a' });
    const { onIntent } = renderScreen({
      cards: [card],
      isReviewOpen: true,
      reviewQueueIds: ['a'],
      reviewIndex: 0,
    });

    expect(screen.getByTestId('leitner-review-session')).toBeInTheDocument();
    expect(screen.getByText('کارت ۱ از ۱')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'بلدم' }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'REVIEW_CARD_ANSWERED', remembered: true });

    fireEvent.click(screen.getByRole('button', { name: 'بلد نیستم' }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'REVIEW_CARD_ANSWERED', remembered: false });
  });

  it('shows the celebratory completion summary when the session finishes', () => {
    renderScreen({
      cards: [makeCard({ id: 'a' })],
      isReviewOpen: true,
      reviewQueueIds: ['a'],
      reviewIndex: 1,
      reviewFinished: true,
      reviewPromoted: 3,
      reviewDemoted: 1,
    });

    expect(screen.getByText('تبریک! مرور امروز تمام شد')).toBeInTheDocument();
    expect(screen.getByText(/۳ کارت به جعبه بالاتر رفت/)).toBeInTheDocument();
  });

  it('renders the loading, error and empty states', () => {
    const { unmount } = render(<LeitnerScreen uiState={makeState({ isLoading: true, stats: null })} onIntent={vi.fn()} />);
    expect(screen.getByText('در حال بارگذاری جعبه لایتنر…')).toBeInTheDocument();
    unmount();

    const onIntent = vi.fn();
    const { unmount: unmountError } = render(
      <LeitnerScreen
        uiState={makeState({ stats: null, isLoading: false, errorMessage: 'خطای شبکه آزمایشی' })}
        onIntent={onIntent}
      />,
    );
    expect(screen.getByText('خطای شبکه آزمایشی')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'تلاش دوباره' }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'REFRESH' });
    unmountError();

    renderScreen({ stats: makeStats({ totalCards: 0 }), cards: [] });
    expect(screen.getByText(/هنوز فلش‌کارتی نداری/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /افزودن اولین کارت/ })).toBeInTheDocument();
  });

  it('shows and dismisses the transient mutation toast', () => {
    const { onIntent } = renderScreen({ mutationError: 'خطا در حذف کارت.' });

    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('خطا در حذف کارت.');

    fireEvent.click(screen.getByRole('button', { name: 'بستن پیام' }));
    expect(onIntent).toHaveBeenCalledWith({ type: 'DISMISS_MUTATION_ERROR' });
  });
});
