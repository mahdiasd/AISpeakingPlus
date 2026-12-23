import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatAiMessage, ChatUserMessage, EvaluationSession } from '@aispeaking/domain';
import { createAiMessage, createUserMessage } from '@aispeaking/domain';
import { UserChatItem } from '../components/UserChatItem.js';
import { AiChatItem } from '../components/AiChatItem.js';
import { ChatBottomBar } from '../components/ChatBottomBar.js';
import { ChatSettingsSheet } from '../components/ChatSettingsSheet.js';
import { WordTokenSelectorSheet } from '../components/WordTokenSelectorSheet.js';
import { HintConfirmDialog } from '../components/HintConfirmDialog.js';
import { MicPermissionDialog } from '../components/MicPermissionDialog.js';
import { ObjectiveSheet } from '../components/ObjectiveSheet.js';
import { FinishConversationDialog } from '../components/FinishConversationDialog.js';
import { OnDeviceModelDownloadDialog } from '../components/OnDeviceModelDownloadDialog.js';

describe('UserChatItem', () => {
  it('shows the grammar-loading badge while a message is being evaluated', () => {
    const chat = createUserMessage('u1', 'I want coffee', { kind: 'sending' });
    render(<UserChatItem chat={chat} />);
    expect(screen.getByText('بررسی گرامر…')).toBeInTheDocument();
  });

  it('shows the success badge for correct grammar', () => {
    const chat: ChatUserMessage = createUserMessage('u1', 'I want coffee', {
      kind: 'answered',
      grammar: '',
      correctedSentence: null,
      hasGrammarError: false,
    });
    render(<UserChatItem chat={chat} />);
    expect(screen.getByText('گرامرت درسته!')).toBeInTheDocument();
  });

  it('renders the grammar tip card and badge for a flagged sentence', () => {
    const chat: ChatUserMessage = createUserMessage('u1', 'I wants coffee', {
      kind: 'answered',
      grammar: 'بهتر است بگویی I want.',
      correctedSentence: 'I want coffee.',
      hasGrammarError: true,
    });
    render(<UserChatItem chat={chat} />);
    expect(screen.getAllByText('نکته گرامری').length).toBeGreaterThan(0);
    expect(screen.getByText('I want coffee.')).toBeInTheDocument();
  });

  it('shows the retry chip and fires the retry callback on failure', () => {
    const onRetry = vi.fn();
    const chat: ChatUserMessage = createUserMessage('u1', 'hello', { kind: 'failed' });
    render(<UserChatItem chat={chat} onRetry={onRetry} />);
    fireEvent.click(screen.getByText('ارسال نشد؛ دوباره تلاش کن'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('AiChatItem', () => {
  it('renders shimmer "Let me think..." status while the AI message is empty', () => {
    const chat = createAiMessage('a1', '');
    render(<AiChatItem chat={chat} characterName="Emily" characterAvatarUrl={null} />);
    expect(screen.getByTestId('ai-typing-dots')).toBeInTheDocument();
    expect(screen.getByText('Let me think...')).toBeInTheDocument();
  });

  it('renders the 4-action row and wires dictionary + copy callbacks', async () => {
    const onOpenDictionary = vi.fn();
    const onCopied = vi.fn();
    const chat: ChatAiMessage = createAiMessage('a1', 'Hello there friend', {
      audioUrl: '/api/v2/tts/audio/a.wav',
      translatedMessage: 'سلام دوست من',
    });
    render(
      <AiChatItem
        chat={chat}
        characterName="Emily"
        characterAvatarUrl={null}
        onOpenDictionary={onOpenDictionary}
        onCopied={onCopied}
      />,
    );
    expect(screen.getByText('پخش')).toBeInTheDocument();
    expect(screen.getByText('ترجمه')).toBeInTheDocument();
    expect(screen.getByText('دیکشنری')).toBeInTheDocument();

    fireEvent.click(screen.getByText('دیکشنری'));
    expect(onOpenDictionary).toHaveBeenCalledWith('Hello there friend');

    // Copy is now awaited: "copied" is only reported once the clipboard write succeeded.
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(async () => {}) },
      configurable: true,
    });
    await act(async () => {
      fireEvent.click(screen.getByLabelText('کپی'));
    });
    expect(onCopied).toHaveBeenCalledTimes(1);
  });

  it('reveals the Persian translation when the translate chip is tapped', () => {
    const chat: ChatAiMessage = createAiMessage('a1', 'Hello there', {
      translatedMessage: 'سلام',
    });
    render(<AiChatItem chat={chat} characterName="Emily" characterAvatarUrl={null} />);
    expect(screen.queryByText('سلام')).toBeNull();
    fireEvent.click(screen.getByText('ترجمه'));
    expect(screen.getByText('سلام')).toBeInTheDocument();
  });
});

describe('ChatBottomBar', () => {
  const baseProps = {
    text: '',
    isRecording: false,
    isRecordingPreparing: false,
    isModelSpeaking: false,
    enabled: true,
    hintsUsedCount: 0,
    isRequestingHint: false,
    sttEngine: 'ON_DEVICE' as const,
    sttConnectionStatus: 'CONNECTED' as const,
    onReconnectStt: () => {},
    onTextChange: () => {},
    onClearText: () => {},
    onInputModeChange: () => {},
    onVoiceToggle: () => {},
    onSendClick: () => {},
    onHintClick: () => {},
    isGuideActive: false,
  };

  it('renders the clustered voice dock with a keyboard toggle in VOICE mode', () => {
    render(<ChatBottomBar {...baseProps} inputMode="VOICE" />);
    expect(screen.getByLabelText('ضبط صدا')).toBeInTheDocument();
    expect(screen.getByLabelText('تایپ متنی')).toBeInTheDocument();
  });

  it('renders the compact English input field in TEXT mode', () => {
    render(<ChatBottomBar {...baseProps} inputMode="TEXT" />);
    expect(screen.getByPlaceholderText('Type in English…')).toBeInTheDocument();
  });

  it('edits transcribed text inline without switching to TEXT mode and stops active recording', () => {
    const onInputModeChange = vi.fn();
    const onVoiceToggle = vi.fn();
    const onTextChange = vi.fn();
    const onClearText = vi.fn();
    const { container, rerender } = render(
      <ChatBottomBar
        {...baseProps}
        inputMode="VOICE"
        isRecording
        text="hello world"
        onInputModeChange={onInputModeChange}
        onVoiceToggle={onVoiceToggle}
        onTextChange={onTextChange}
        onClearText={onClearText}
      />,
    );
    expect(screen.queryByText('رونویسی همزمان صدا')).toBeNull();
    const actionsRow = container.querySelector('.chat-stt-actions');
    const capsule = container.querySelector('.chat-stt-capsule--live');
    expect(actionsRow).not.toBeNull();
    expect(capsule).not.toBeNull();
    expect(actionsRow?.nextElementSibling).toBe(capsule);

    // Tapping the live transcript text stops recording and stays in VOICE mode.
    fireEvent.click(screen.getByLabelText('ویرایش متن رونویسی‌شده'));
    expect(onVoiceToggle).toHaveBeenCalledWith(false);
    expect(onInputModeChange).not.toHaveBeenCalled();

    // Tapping the edit icon also stops recording without switching to TEXT mode.
    fireEvent.click(screen.getByLabelText('ویرایش متن'));
    expect(onVoiceToggle).toHaveBeenCalledTimes(2);
    expect(onInputModeChange).not.toHaveBeenCalled();

    // Once recording stops, the text inside the capsule is directly editable inline.
    const onSendClick = vi.fn();
    rerender(
      <ChatBottomBar
        {...baseProps}
        inputMode="VOICE"
        isRecording={false}
        text="hello world"
        onInputModeChange={onInputModeChange}
        onVoiceToggle={onVoiceToggle}
        onTextChange={onTextChange}
        onClearText={onClearText}
        onSendClick={onSendClick}
      />,
    );
    const inlineInput = screen.getByLabelText('ویرایش متن رونویسی‌شده') as HTMLTextAreaElement;
    expect(inlineInput.tagName).toBe('TEXTAREA');
    fireEvent.change(inlineInput, { target: { value: 'hello there' } });
    expect(onTextChange).toHaveBeenCalledWith('hello there');
    expect(onInputModeChange).not.toHaveBeenCalled();

    fireEvent.keyDown(inlineInput, { key: 'Enter' });
    expect(onSendClick).toHaveBeenCalledTimes(1);

    // Clearing goes through the dedicated action (it also resets the dictation state).
    fireEvent.click(screen.getByLabelText('پاک کردن'));
    expect(onClearText).toHaveBeenCalledTimes(1);
  });

  it('animates the suggest button away once the user starts typing in TEXT mode', () => {
    const { container, rerender } = render(<ChatBottomBar {...baseProps} inputMode="TEXT" text="" />);
    const hintSlot = container.querySelector('.chat-dock-side--hint') as HTMLElement & { inert: boolean };
    expect(hintSlot).not.toHaveClass('chat-dock-side--hint-hidden');
    expect(hintSlot.inert).toBe(false);

    rerender(<ChatBottomBar {...baseProps} inputMode="TEXT" text="H" />);
    expect(hintSlot).toHaveClass('chat-dock-side--hint-hidden');
    expect(hintSlot.inert).toBe(true);
    expect(hintSlot.getAttribute('aria-hidden')).toBe('true');

    rerender(<ChatBottomBar {...baseProps} inputMode="TEXT" text="" />);
    expect(hintSlot).not.toHaveClass('chat-dock-side--hint-hidden');
    expect(hintSlot.inert).toBe(false);
  });

  it('renders the custom lightbulb suggest icon and paper-plane send icon', () => {
    const { container } = render(<ChatBottomBar {...baseProps} inputMode="VOICE" text="Hi" />);
    expect(container.querySelector('button[aria-label="راهنما"] svg')?.getAttribute('viewBox')).toBe('0 0 32 32');
    expect(container.querySelector('button[aria-label="ارسال پیام"] svg')?.getAttribute('viewBox')).toBe('0 0 512 512');
  });
});

describe('ChatSettingsSheet', () => {
  it('renders only the on-device Whistle STT card', () => {
    render(
      <ChatSettingsSheet
        visible
        currentEngine="ON_DEVICE"
        connectionStatus="CONNECTED"
        onReconnect={() => {}}
        onDismiss={() => {}}
      />,
    );
    expect(screen.getByText('تشخیص گفتار آفلاین (Whistle)')).toBeInTheDocument();
    expect(screen.queryByText('سرویس صوتی هوشمند اپلیکیشن')).toBeNull();
    expect(screen.queryByText('تشخیص گفتار مرورگر / دستگاه')).toBeNull();
  });
});

describe('WordTokenSelectorSheet', () => {
  it('expands a contiguous multi-word phrase and forwards the selection', () => {
    const onWordSelected = vi.fn();
    render(
      <WordTokenSelectorSheet
        visible
        sentence="Hello, world! Nice to meet you."
        onDismiss={() => {}}
        onWordSelected={onWordSelected}
      />,
    );
    fireEvent.click(screen.getByText('Hello,'));
    fireEvent.click(screen.getByText('world!'));
    expect(screen.getByText('Hello world')).toBeInTheDocument();

    fireEvent.click(screen.getByText('مشاهده در دیکشنری'));
    expect(onWordSelected).toHaveBeenCalledWith('Hello world', 'Hello, world! Nice to meet you.');
  });
});

describe('dialogs and sheets render required copy', () => {
  it('renders the hint confirm dialog penalty copy', () => {
    render(<HintConfirmDialog visible hintsUsedCount={2} onConfirm={() => {}} onDismiss={() => {}} />);
    expect(screen.getByText('راهنما می‌خوای؟')).toBeInTheDocument();
    expect(screen.getByText(/تا الان ۲ بار از راهنما استفاده کردی/)).toBeInTheDocument();
  });

  it('renders the mic permission dialog and its permanently-denied state', () => {
    const { rerender } = render(
      <MicPermissionDialog visible isPermanentlyDenied={false} onGrant={() => {}} onDismiss={() => {}} />,
    );
    expect(screen.getByText('دسترسی به میکروفون')).toBeInTheDocument();

    rerender(<MicPermissionDialog visible isPermanentlyDenied onGrant={() => {}} onDismiss={() => {}} />);
    expect(screen.getByText('دسترسی مسدود شده است')).toBeInTheDocument();
  });

  it('renders the objective sheet goal and briefing sections', () => {
    render(
      <ObjectiveSheet
        visible
        stage={{
          id: 'stage-1',
          orderIndex: 1,
          seasonNumber: 1,
          seasonTitleFa: 'فصل ۱',
          phaseNumber: 1,
          phaseTitleFa: 'فاز ۱',
          title: 'Ordering Coffee',
          titleFa: 'سفارش قهوه',
          briefing: '',
          briefingFa: 'در یک کافه هستی.',
          targetObjective: '',
          targetObjectiveFa: 'یک قهوه سفارش بده.',
          characterBehavior: null,
          backgroundUrl: '',
          characterName: 'Emily',
          characterAvatarUrl: null,
          characterGender: 'female',
          voiceId: null,
          initialSpeaker: 'Model',
          maxTurns: 8,
          lockStatus: 'UNLOCKED',
          userProgress: null,
        }}
        onDismiss={() => {}}
      />,
    );
    expect(screen.getByText('هدف تو در این مرحله')).toBeInTheDocument();
    expect(screen.getByText('ماجرا چیست؟')).toBeInTheDocument();
  });

  it('renders the finish dialog summary and opens the grammar review', () => {
    const evaluation: EvaluationSession = {
      stageId: 'stage-1',
      hintsUsedCount: 1,
      grammarErrorsCount: 1,
      objectiveCompleted: true,
      grammarErrors: [{ original: 'I goes', correction: 'I go', explanationFa: 'زمان فعل' }],
      calculatedStars: 2,
      score: 85,
      isHighScore: true,
      unlockedNextStage: true,
      feedbackFa: 'عالی بود!',
    };
    render(
      <FinishConversationDialog
        visible
        evaluation={evaluation}
        onContinueChatting={() => {}}
        onReplayStage={() => {}}
        onConfirmAndNext={() => {}}
        onDismissRequest={() => {}}
      />,
    );
    expect(screen.getByText('آفرین! خیلی خوب صحبت کردی')).toBeInTheDocument();
    expect(screen.getByText('+۸۵ امتیاز')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'راهنمای امتیازدهی و ستاره‌ها' }));
    const finishDialog = screen.getByRole('dialog', { name: 'کارنامه مرحله' });
    const scoringDialog = screen.getByRole('dialog', { name: 'راهنمای امتیازدهی و ستاره‌ها' });
    expect(scoringDialog.parentElement).toBe(document.body);
    expect(finishDialog.contains(scoringDialog)).toBe(false);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'راهنمای امتیازدهی و ستاره‌ها' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'کارنامه مرحله' })).toBeInTheDocument();

    fireEvent.click(screen.getByText('مشاهده خطاها'));
    expect(screen.getByText('بررسی خطاهای گرامری (۱)')).toBeInTheDocument();
    expect(screen.getByText('I go')).toBeInTheDocument();
  });

  it('renders FinishConversationDialog incomplete-goal actions without continue-for-goal button', () => {
    const onDismissRequest = vi.fn();
    const onReplayStage = vi.fn();
    const onExitWithoutSave = vi.fn();
    const incompleteEvaluation: EvaluationSession = {
      stageId: 'stage-1',
      objectiveCompleted: false,
      grammarErrorsCount: 0,
      grammarErrors: [],
      hintsUsedCount: 0,
      calculatedStars: 0,
      score: 0,
      isHighScore: false,
      unlockedNextStage: false,
      feedbackFa: '',
    };
    render(
      <FinishConversationDialog
        visible
        evaluation={incompleteEvaluation}
        onContinueChatting={() => {}}
        onReplayStage={onReplayStage}
        onConfirmAndNext={() => {}}
        onDismissRequest={onDismissRequest}
        onExitWithoutSave={onExitWithoutSave}
      />,
    );

    expect(screen.getByText('۰ امتیاز')).toBeInTheDocument();
    expect(screen.queryByText('ادامه گفتگو برای تکمیل هدف')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('بستن'));
    expect(onDismissRequest).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('تلاش از ابتدا'));
    expect(onReplayStage).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('خروج بدون ثبت امتیاز'));
    expect(onExitWithoutSave).toHaveBeenCalledTimes(1);
  });

  it('renders OnDeviceModelDownloadDialog with close button and download trigger only', () => {
    const onStartDownload = vi.fn();
    const onCancel = vi.fn();
    render(
      <OnDeviceModelDownloadDialog
        visible
        downloadState={{ status: 'idle', loadedBytes: 0, totalBytes: 0, errorMessage: null }}
        onStartDownload={onStartDownload}
        onCancel={onCancel}
      />,
    );

    expect(screen.queryByText('بازگشت')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('بستن'));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText('دانلود بسته زبان انگلیسی'));
    expect(onStartDownload).toHaveBeenCalledTimes(1);
  });

  it('renders loading and failed states on AiChatItem play button', () => {
    const onPlayVoice = vi.fn();
    const { rerender } = render(
      <AiChatItem
        chat={createAiMessage('ai-1', 'Hello there!', { voiceState: 'Loading' })}
        characterName="Sarah"
        characterAvatarUrl={null}
        onPlayVoice={onPlayVoice}
      />,
    );

    const loadingBtn = screen.getByLabelText('در حال آماده‌سازی صدا');
    expect(loadingBtn).toBeDisabled();
    expect(screen.getByText('آماده‌سازی صدا')).toBeInTheDocument();

    rerender(
      <AiChatItem
        chat={createAiMessage('ai-1', 'Hello there!', { voiceState: 'Failed' })}
        characterName="Sarah"
        characterAvatarUrl={null}
        onPlayVoice={onPlayVoice}
      />,
    );

    const failedBtn = screen.getByLabelText('صدا نرسید، تلاش مجدد');
    expect(failedBtn).not.toBeDisabled();
    expect(screen.getByText('صدا نرسید')).toBeInTheDocument();
    fireEvent.click(failedBtn);
    expect(onPlayVoice).toHaveBeenCalledTimes(1);
  });

  it('displays sttError in ChatBottomBar when sttConnectionStatus is ERROR', () => {
    render(
      <ChatBottomBar
        inputMode="VOICE"
        text=""
        isRecording={false}
        isRecordingPreparing={false}
        isModelSpeaking={false}
        enabled
        hintsUsedCount={0}
        isRequestingHint={false}
        sttEngine="ON_DEVICE"
        sttConnectionStatus="ERROR"
        sttError="موتور تشخیص گفتار آماده نیست."
        isSttModelReady
        onReconnectStt={vi.fn()}
        onTextChange={vi.fn()}
        onClearText={vi.fn()}
        onInputModeChange={vi.fn()}
        onVoiceToggle={vi.fn()}
        onSendClick={vi.fn()}
        onHintClick={vi.fn()}
        isGuideActive={false}
      />,
    );

    expect(screen.getByText('موتور تشخیص گفتار آماده نیست.')).toBeInTheDocument();
  });
});
