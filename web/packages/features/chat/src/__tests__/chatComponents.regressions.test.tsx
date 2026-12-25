import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatAiMessage, ChatUserMessage, EvaluationSession } from '@aispeaking/domain';
import { AiChatItem } from '../components/AiChatItem.js';
import { UserChatItem } from '../components/UserChatItem.js';
import { ChatBottomBar, type ChatBottomBarProps } from '../components/ChatBottomBar.js';
import { ChatToolbar } from '../components/ChatToolbar.js';
import { FinishConversationDialog } from '../components/FinishConversationDialog.js';
import { WordTokenSelectorSheet } from '../components/WordTokenSelectorSheet.js';
import { OnDeviceModelDownloadDialog } from '../components/OnDeviceModelDownloadDialog.js';

const EMOJI = /\p{Extended_Pictographic}/u;

function aiMessage(overrides: Partial<ChatAiMessage> = {}): ChatAiMessage {
  return {
    kind: 'ai',
    uid: 'ai-1',
    message: 'Hello there, how are you today?',
    translatedMessage: null,
    audioUrl: '/a.wav',
    voiceState: 'Stopped',
    objectiveCompleted: false,
    ...overrides,
  };
}

const barProps: ChatBottomBarProps = {
  inputMode: 'TEXT',
  text: '',
  isRecording: false,
  isRecordingPreparing: false,
  isModelSpeaking: false,
  enabled: true,
  hintsUsedCount: 0,
  isRequestingHint: false,
  sttEngine: 'ON_DEVICE',
  sttConnectionStatus: 'CONNECTED',
  onReconnectStt: () => {},
  onTextChange: () => {},
  onClearText: () => {},
  onInputModeChange: () => {},
  onVoiceToggle: () => {},
  onSendClick: () => {},
  onHintClick: () => {},
  isGuideActive: false,
};

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('C9 — input notices', () => {
  it('shows the notice in TEXT mode without the STT retry button', () => {
    render(<ChatBottomBar {...barProps} inputMode="TEXT" inputNotice="فقط انگلیسی بنویس." />);
    expect(screen.getByText('فقط انگلیسی بنویس.')).toBeInTheDocument();
    expect(screen.queryByText('تلاش مجدد')).toBeNull();
  });

  it('keeps the STT banner VOICE-only', () => {
    render(<ChatBottomBar {...barProps} inputMode="TEXT" sttError="موتور تشخیص گفتار آماده نیست." />);
    expect(screen.queryByText('موتور تشخیص گفتار آماده نیست.')).toBeNull();
  });
});

describe('C10 — text field keeps the keyboard', () => {
  it('stays focusable (readOnly, not disabled) while the AI answers', () => {
    render(<ChatBottomBar {...barProps} inputMode="TEXT" isModelSpeaking enabled={false} />);
    const field = screen.getByLabelText('پیام انگلیسی شما') as HTMLTextAreaElement;
    expect(field.disabled).toBe(false);
    expect(field.readOnly).toBe(true);
  });

  it('focuses the field when switching into TEXT mode', () => {
    render(<ChatBottomBar {...barProps} inputMode="TEXT" />);
    expect(document.activeElement).toBe(screen.getByLabelText('پیام انگلیسی شما'));
  });

  it('does not make a hidden dock inert while the text field still has focus', () => {
    const { container, rerender } = render(<ChatBottomBar {...barProps} inputMode="TEXT" />);
    rerender(<ChatBottomBar {...barProps} inputMode="TEXT" isModelSpeaking enabled={false} />);
    expect((container.querySelector('.chat-dock-wrap') as HTMLElement & { inert: boolean }).inert).toBe(false);
  });

  it('makes a hidden dock inert when nothing inside is focused', () => {
    const { container, rerender } = render(<ChatBottomBar {...barProps} inputMode="VOICE" />);
    rerender(<ChatBottomBar {...barProps} inputMode="VOICE" isModelSpeaking enabled={false} />);
    expect((container.querySelector('.chat-dock-wrap') as HTMLElement & { inert: boolean }).inert).toBe(true);
  });
});

describe('C19 — hint button', () => {
  it('is disabled and shows loading spinner while a hint is being requested', () => {
    render(<ChatBottomBar {...barProps} inputMode="VOICE" isRequestingHint />);
    expect((screen.getByLabelText('راهنما') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('hint-loading-spinner')).toBeInTheDocument();
  });

  it('shows wait prompt while microphone is preparing', () => {
    render(<ChatBottomBar {...barProps} inputMode="VOICE" isRecording isRecordingPreparing />);
    expect(screen.getByText('چند لحظه صبر کن…')).toBeInTheDocument();
  });
});

describe('send gating while a turn is in flight', () => {
  it('disables sending between text_done and done', () => {
    const onSendClick = vi.fn();
    render(
      <ChatBottomBar {...barProps} inputMode="TEXT" text="hello" isTurnInFlight onSendClick={onSendClick} />,
    );
    const send = screen.getByLabelText('ارسال پیام') as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.keyDown(screen.getByLabelText('پیام انگلیسی شما'), { key: 'Enter' });
    expect(onSendClick).not.toHaveBeenCalled();
  });
});

describe('C4/C26 — toolbar', () => {
  const toolbarProps = {
    stage: { titleFa: 'سفارش قهوه' } as never,
    userLevel: 'A1',
    turnsCount: 0,
    isFinishing: false,
    isDark: true,
    onObjectiveClick: () => {},
    onHeaderClick: () => {},
    onFinishConversationClick: () => {},
  };

  it('disables the finish button while a turn is in flight', () => {
    render(<ChatToolbar {...toolbarProps} isTurnInFlight />);
    expect((screen.getByText('پایان').closest('button') as HTMLButtonElement).disabled).toBe(true);
  });

  it('renders the back button as the last (top-right) control and wires it', () => {
    const onBackClick = vi.fn();
    const { container } = render(<ChatToolbar {...toolbarProps} onBackClick={onBackClick} />);
    const back = screen.getByLabelText('بازگشت');
    expect(container.querySelector('.chat-toolbar')?.lastElementChild).toBe(back);
    fireEvent.click(back);
    expect(onBackClick).toHaveBeenCalledTimes(1);
  });
});

describe('C21 — copy feedback', () => {
  it('reports success only after the clipboard write resolves', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const onCopied = vi.fn();
    const onCopyFailed = vi.fn();
    render(
      <AiChatItem chat={aiMessage()} characterName="Emily" characterAvatarUrl={null} onCopied={onCopied} onCopyFailed={onCopyFailed} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByLabelText('کپی'));
    });
    expect(writeText).toHaveBeenCalledWith('Hello there, how are you today?');
    expect(onCopied).toHaveBeenCalledTimes(1);
    expect(onCopyFailed).not.toHaveBeenCalled();
  });

  it('reports failure (and never "copied") when the clipboard rejects', async () => {
    const writeText = vi.fn(async () => {
      throw new Error('NotAllowedError');
    });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const onCopied = vi.fn();
    const onCopyFailed = vi.fn();
    render(
      <AiChatItem chat={aiMessage()} characterName="Emily" characterAvatarUrl={null} onCopied={onCopied} onCopyFailed={onCopyFailed} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByLabelText('کپی'));
    });
    expect(onCopied).not.toHaveBeenCalled();
    expect(onCopyFailed).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText('کپی شد')).toBeNull();
  });

  it('reports failure when the Clipboard API is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const onCopied = vi.fn();
    const onCopyFailed = vi.fn();
    render(
      <AiChatItem chat={aiMessage()} characterName="Emily" characterAvatarUrl={null} onCopied={onCopied} onCopyFailed={onCopyFailed} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByLabelText('کپی'));
    });
    expect(onCopied).not.toHaveBeenCalled();
    expect(onCopyFailed).toHaveBeenCalledTimes(1);
  });
});

describe('C20 — typewriter', () => {
  it('starts a single animation-frame loop while chunks keep arriving', () => {
    vi.useFakeTimers();
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    const cancelRafSpy = vi.spyOn(globalThis, 'cancelAnimationFrame');
    const props = { characterName: 'Emily', characterAvatarUrl: null, isStreaming: true } as const;
    const { rerender } = render(<AiChatItem {...props} chat={aiMessage({ message: 'Hel', audioUrl: null, voiceState: 'Loading' })} />);
    for (const text of ['Hello', 'Hello th', 'Hello there,', 'Hello there, how']) {
      rerender(<AiChatItem {...props} chat={aiMessage({ message: text, audioUrl: null, voiceState: 'Loading' })} />);
    }
    expect(rafSpy).toHaveBeenCalledTimes(1);
    expect(cancelRafSpy).not.toHaveBeenCalled();
  });

  it('keeps revealing after streaming ends instead of jumping to the full text', () => {
    vi.useFakeTimers();
    const full = 'This is a fairly long assistant reply that should be typed out smoothly.';
    const props = { characterName: 'Emily', characterAvatarUrl: null } as const;
    const { rerender } = render(<AiChatItem {...props} isStreaming chat={aiMessage({ message: 'This', audioUrl: null })} />);
    act(() => vi.advanceTimersByTime(100));
    // text_done: whole text arrives and `isStreaming` flips off in the same render.
    rerender(<AiChatItem {...props} isStreaming={false} chat={aiMessage({ message: full, audioUrl: null })} />);
    expect(screen.queryByText(full)).toBeNull();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText(full)).toBeInTheDocument();
  });
});

describe('C6 — failed bubble', () => {
  const failed = (reason?: string): ChatUserMessage => ({
    kind: 'user',
    uid: 'u-7',
    message: 'hello',
    status: { kind: 'failed', ...(reason ? { reason } : {}) },
  });

  it('shows the failure reason and retries with its own uid', () => {
    const onRetry = vi.fn();
    render(<UserChatItem chat={failed('برای ادامه به اشتراک نیاز داری.')} onRetry={onRetry} />);
    expect(screen.getByText('برای ادامه به اشتراک نیاز داری.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('ارسال نشد؛ دوباره تلاش کن'));
    expect(onRetry).toHaveBeenCalledWith('u-7');
  });
});

describe('C25/C5 — finish dialog', () => {
  const evaluation = (overrides: Partial<EvaluationSession> = {}): EvaluationSession => ({
    stageId: 's1',
    hintsUsedCount: 0,
    grammarErrorsCount: 0,
    objectiveCompleted: true,
    grammarErrors: [],
    calculatedStars: 3,
    score: 100,
    isHighScore: false,
    unlockedNextStage: true,
    feedbackFa: '',
    ...overrides,
  });
  const handlers = {
    onContinueChatting: () => {},
    onReplayStage: () => {},
    onConfirmAndNext: () => {},
    onDismissRequest: () => {},
  };

  it.each([3, 2, 1, 0])('contains no emoji for %i stars', (stars) => {
    const { baseElement } = render(
      <FinishConversationDialog visible evaluation={evaluation({ calculatedStars: stars })} {...handlers} />,
    );
    expect(baseElement.textContent ?? '').not.toMatch(EMOJI);
  });

  it('says the result was not saved and offers a retry instead of the confirm button', () => {
    const onRetrySave = vi.fn();
    const onConfirmAndNext = vi.fn();
    render(
      <FinishConversationDialog
        visible
        evaluation={evaluation({ isPersisted: false, unlockedNextStage: false, feedbackFa: 'ذخیره نشد؛ دوباره ثبتش کن.' })}
        {...handlers}
        onConfirmAndNext={onConfirmAndNext}
        onRetrySave={onRetrySave}
      />,
    );
    expect(screen.getByText('نتیجه ذخیره نشد')).toBeInTheDocument();
    expect(screen.queryByText('ثبت نتیجه و ادامه مسیر')).toBeNull();
    fireEvent.click(screen.getByText('ذخیره دوباره‌ی نتیجه'));
    expect(onRetrySave).toHaveBeenCalledTimes(1);
    expect(onConfirmAndNext).not.toHaveBeenCalled();
  });

  it('resets the grammar-errors sub-view when a new evaluation arrives', () => {
    const withErrors = evaluation({
      grammarErrorsCount: 1,
      grammarErrors: [{ original: 'I wants', correction: 'I want', explanationFa: 'نکته' }],
    });
    const { rerender } = render(<FinishConversationDialog visible evaluation={withErrors} {...handlers} />);
    fireEvent.click(screen.getByText('مشاهده خطاها'));
    expect(screen.getByText('متوجه شدم، بازگشت به کارنامه')).toBeInTheDocument();
    rerender(
      <FinishConversationDialog visible evaluation={evaluation({ grammarErrorsCount: 0 })} {...handlers} />,
    );
    expect(screen.queryByText('متوجه شدم، بازگشت به کارنامه')).toBeNull();
  });
});

describe('C22 — model download dialog', () => {
  const idle = { status: 'idle', loadedBytes: 0, totalBytes: 0, errorMessage: null } as const;

  it('shows an indeterminate ring when the total size is unknown', () => {
    render(
      <OnDeviceModelDownloadDialog
        visible
        downloadState={{ status: 'downloading', loadedBytes: 3 * 1024 * 1024, totalBytes: 0, errorMessage: null }}
        onStartDownload={() => {}}
        onCancel={() => {}}
      />,
    );
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBeNull();
    expect(screen.getByText('3.0 MB')).toBeInTheDocument();
  });

  it('tells the truth about cancelling a running download', () => {
    const onCancel = vi.fn();
    render(
      <OnDeviceModelDownloadDialog
        visible
        downloadState={{ status: 'downloading', loadedBytes: 1024, totalBytes: 2048, errorMessage: null }}
        onStartDownload={() => {}}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByText('با بستن این پنجره دانلود لغو می‌شود.')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('لغو دانلود و بستن'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('does not hard-code a size before the total is known', () => {
    render(<OnDeviceModelDownloadDialog visible downloadState={idle} onStartDownload={() => {}} onCancel={() => {}} />);
    expect(screen.queryByText('۱۸٫۴ MB')).toBeNull();
  });
});

describe('C24 — word selection resets when the sentence changes', () => {
  it('drops the previous selection if the sheet is re-used for another sentence', () => {
    const props = { visible: true, onDismiss: () => {}, onWordSelected: () => {} };
    const { rerender } = render(<WordTokenSelectorSheet {...props} sentence="Hello, world!" />);
    fireEvent.click(screen.getByText('Hello,'));
    expect(screen.getByText('Hello')).toBeInTheDocument();

    rerender(<WordTokenSelectorSheet {...props} sentence="Hello, again!" />);

    expect(screen.queryByText('Hello')).not.toBeInTheDocument();
  });
});
