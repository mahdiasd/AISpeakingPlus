import { lazy, Suspense, useCallback, useEffect, useRef } from 'react';
import type { ChatMessage } from '@aispeaking/domain';
import {
  AppGuideHost,
  LoaderGooeyBlobs,
  GameAvatar,
  GameText,
  GlassCard,
  NoiseBg,
  DoneIcon,
  RefreshIcon,
  useIsDesktop,
} from '@aispeaking/ui';
import { buildGuideSteps, deriveUserScrolledAway, type ChatUiState } from './ChatContract.js';
import type { ChatActions } from './useChatController.js';
import { useIsDarkTheme } from './theme.js';
import { useStickToBottomOnResize } from './useStickToBottomOnResize.js';
import { ChatToolbar } from './components/ChatToolbar.js';
import { UserChatItem } from './components/UserChatItem.js';
import { AiChatItem, AiThinkingStatus } from './components/AiChatItem.js';
import { ChatBottomBar } from './components/ChatBottomBar.js';
import { HintSuggestionCue } from './components/HintSuggestionCue.js';
import { HintConfirmDialog } from './components/HintConfirmDialog.js';
import { ObjectiveSheet } from './components/ObjectiveSheet.js';
import { LanguageLevelSheet } from './components/LanguageLevelSheet.js';
import { ChatSettingsSheet } from './components/ChatSettingsSheet.js';
import { OnDeviceModelDownloadDialog } from './components/OnDeviceModelDownloadDialog.js';
import { MicPermissionDialog } from './components/MicPermissionDialog.js';
import { ChatExitConfirmDialog } from './components/ChatExitConfirmDialog.js';
import './ChatScreen.css';

// Heavy, rarely-opened surfaces are split out of the chat entry chunk.
const FinishConversationDialog = lazy(() =>
  import('./components/FinishConversationDialog.js').then((m) => ({ default: m.FinishConversationDialog })),
);
const WordTokenSelectorSheet = lazy(() =>
  import('./components/WordTokenSelectorSheet.js').then((m) => ({ default: m.WordTokenSelectorSheet })),
);
const DictionaryDetailSheet = lazy(() =>
  import('@aispeaking/ui/components/DictionaryDetailSheet').then((m) => ({
    default: m.DictionaryDetailSheet,
  })),
);

export interface ChatScreenProps {
  readonly uiState: ChatUiState;
  readonly actions: ChatActions;
  readonly onNavigateBack: () => void;
}

/**
 * 2026 Apple Liquid Glass AI stage chat screen. Renders the responsive scene, HUD toolbar,
 * LTR transcript, dockless footer, all sheets/dialogs and the first-visit spotlight guide.
 */
export function ChatScreen({ uiState, actions, onNavigateBack }: ChatScreenProps) {
  const isDark = useIsDarkTheme();
  const isDesktop = useIsDesktop();
  const transcriptRef = useRef<HTMLDivElement>(null);
  const userScrolledAwayRef = useRef(false);
  const lastScrollTopRef = useRef(0);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const node = transcriptRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior });
  }, []);

  // Throttled auto-scroll as the transcript grows or streams.
  const lastMessage = uiState.messages[uiState.messages.length - 1];
  const lastTextLength = lastMessage
    ? lastMessage.kind === 'waiting'
      ? 0
      : lastMessage.message.length
    : 0;
  const lastUserUid = findLastUserUid(uiState.messages);

  // Sending a new message always brings the conversation back into view, even if the user had
  // scrolled up to re-read something.
  useEffect(() => {
    if (lastUserUid !== null) userScrolledAwayRef.current = false;
  }, [lastUserUid]);

  // Coalesced to one scroll per frame, always flushing the latest content (no dropped trailing update).
  useEffect(() => {
    if (userScrolledAwayRef.current) return undefined;
    const frame = requestAnimationFrame(() => {
      if (!userScrolledAwayRef.current) scrollToBottom('auto');
    });
    return () => cancelAnimationFrame(frame);
  }, [
    uiState.messages.length,
    lastTextLength,
    lastUserUid,
    uiState.isModelSpeaking,
    uiState.inputMode,
    scrollToBottom,
  ]);

  // Rows grow after their last text update (typewriter reveal, action chips); keep following the bottom.
  const shouldFollowBottom = useCallback(() => !userScrolledAwayRef.current, []);
  useStickToBottomOnResize(
    transcriptRef,
    shouldFollowBottom,
    `${uiState.messages.length}|${uiState.stage != null}|${uiState.stageLoadError != null}`,
  );

  const { showToast } = actions;
  const handleCopied = useCallback(() => showToast('متن پیام در کلیپ‌بورد کپی شد'), [showToast]);
  const handleCopyFailed = useCallback(
    () => showToast('کپی انجام نشد. دوباره تلاش کن.', true),
    [showToast],
  );

  const handleScroll = useCallback(() => {
    const node = transcriptRef.current;
    if (!node) return;
    userScrolledAwayRef.current = deriveUserScrolledAway({
      wasAway: userScrolledAwayRef.current,
      scrollHeight: node.scrollHeight,
      scrollTop: node.scrollTop,
      clientHeight: node.clientHeight,
      lastScrollTop: lastScrollTopRef.current,
    });
    lastScrollTopRef.current = node.scrollTop;
  }, []);

  // Keep the newest message in view when the mobile keyboard opens in TEXT mode.
  useEffect(() => {
    if (uiState.inputMode !== 'TEXT') return undefined;
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    let frame = 0;
    const handleResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => scrollToBottom('smooth'));
    };
    viewport.addEventListener('resize', handleResize);
    return () => {
      viewport.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frame);
    };
  }, [uiState.inputMode, scrollToBottom]);

  const stage = uiState.stage;
  const backgroundUrl = stage?.backgroundUrl ?? '';
  const vignette = isDark
    ? 'linear-gradient(0deg, rgba(7,8,16,0.78) 0%, rgba(9,12,24,0.34) 24%, rgba(9,12,24,0.30) 60%, rgba(7,8,16,0.74) 100%)'
    : 'linear-gradient(0deg, rgba(241,245,249,0.58) 0%, rgba(248,250,252,0.22) 26%, rgba(248,250,252,0.24) 62%, rgba(241,245,249,0.58) 100%)';
  // Soft veil for the artwork rendered inside the desktop glass column, so the
  // frosted glass shell stays luminous while transcript and controls remain high-contrast.
  const stageInnerScrim = isDark
    ? 'linear-gradient(0deg, rgba(9,11,22,0.68) 0%, rgba(12,15,28,0.32) 26%, rgba(12,15,28,0.28) 64%, rgba(9,11,22,0.64) 100%)'
    : 'linear-gradient(0deg, rgba(248,250,252,0.76) 0%, rgba(248,250,252,0.48) 28%, rgba(248,250,252,0.48) 64%, rgba(248,250,252,0.76) 100%)';

  const showEmptyState = !uiState.stageLoadError && stage != null && uiState.messages.length === 0 && stage.initialSpeaker !== 'Model';
  const showLoading = !uiState.stageLoadError && stage == null;

  return (
    <div dir="rtl" className="chat-screen">
      <NoiseBg />
      {/* Background layers */}
      {isDesktop ? (
        <>
          {backgroundUrl ? (
            <div className="chat-screen__desktop-backdrop" style={{ backgroundImage: `url(${backgroundUrl})` }} aria-hidden="true" />
          ) : null}
          <div className="chat-screen__scrim" style={{ background: vignette }} />
        </>
      ) : (
        <>
          {backgroundUrl ? (
            <div className="chat-screen__bg" style={{ backgroundImage: `url(${backgroundUrl})` }} aria-hidden="true" />
          ) : null}
          <div className="chat-screen__scrim" style={{ background: vignette }} />
        </>
      )}

      <div className="chat-screen__column">
        <div className="chat-screen__glass-stage">
          {isDesktop ? (
            <>
              <div
                className="chat-screen__stage-bg"
                style={{ backgroundImage: `url(${backgroundUrl})` }}
                aria-hidden="true"
              />
              <div
                className="chat-screen__stage-scrim"
                style={{ background: stageInnerScrim }}
                aria-hidden="true"
              />
            </>
          ) : null}
          <ChatToolbar
            stage={stage}
            userLevel={uiState.userLevel}
            turnsCount={uiState.turnsCount}
            isFinishing={uiState.isSubmittingEvaluation}
            isTurnInFlight={uiState.isTurnInFlight}
            isDark={isDark}
            onObjectiveClick={actions.openObjectiveSheet}
            onHeaderClick={actions.openLanguageLevelSheet}
            onFinishConversationClick={() => actions.openExitConfirmDialog(true)}
          />

          {/* Transcript viewport */}
          <div
            className="chat-screen__transcript"
            ref={transcriptRef}
            onScroll={handleScroll}
            dir="ltr"
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-label="گفتگو"
            data-testid="chat-transcript"
          >
            {uiState.stageLoadError ? (
              <StageLoadErrorState
                title={stage != null ? 'خطا در شروع گفتگو' : 'خطا در باز کردن مرحله'}
                message={uiState.stageLoadError}
                onRetry={actions.retryLoadStage}
                onBack={onNavigateBack}
              />
            ) : showLoading ? (
              <LoadingState />
            ) : (
              <>
                {showEmptyState && stage ? (
                  <YourTurnState characterName={stage.characterName} avatarUrl={stage.characterAvatarUrl} />
                ) : null}
                {uiState.messages.map((message: ChatMessage) => (
                  <div key={message.uid} className="chat-bubble-row" style={{ display: 'flex', width: '100%', justifyContent: 'flex-start' }}>
                    {message.kind === 'user' ? (
                      <div style={{ marginInlineStart: 'auto', width: '100%', display: 'flex', justifyContent: 'flex-end' }}>
                        <UserChatItem chat={message} onRetry={actions.retrySendMessage} />
                      </div>
                    ) : message.kind === 'ai' ? (
                      <AiChatItem
                        chat={message}
                        characterName={stage?.characterName ?? ''}
                        characterAvatarUrl={stage?.characterAvatarUrl ?? null}
                        isStreaming={
                          uiState.isModelSpeaking &&
                          message.uid === uiState.messages[uiState.messages.length - 1]?.uid
                        }
                        onPlayVoice={actions.playAiVoice}
                        onStopVoice={actions.stopAiVoice}
                        onCopied={handleCopied}
                        onCopyFailed={handleCopyFailed}
                        onOpenDictionary={actions.openWordSelector}
                      />
                    ) : (
                      <TypingBubble characterName={stage?.characterName ?? ''} avatarUrl={stage?.characterAvatarUrl ?? null} />
                    )}
                  </div>
                ))}
                <div style={{ height: '8px' }} aria-hidden="true" />
              </>
            )}
          </div>

          {!uiState.stageLoadError && stage != null ? (
            <>
              <HintSuggestionCue
                visible={uiState.hintSuggestion != null || uiState.hintError != null}
                suggestion={uiState.hintSuggestion}
                errorMessage={uiState.hintError}
                onApplySuggestion={(suggestion) => {
                  actions.onMessageTextChanged(suggestion);
                  actions.setInputMode('TEXT');
                  actions.dismissHint();
                }}
                onDismiss={actions.dismissHint}
                onRetry={actions.requestHint}
              />

              <ChatBottomBar
                inputMode={uiState.inputMode}
                text={uiState.messageText}
                isRecording={uiState.isRecording}
                isRecordingPreparing={uiState.isRecordingPreparing}
                isModelSpeaking={uiState.isModelSpeaking}
                enabled={!uiState.isModelSpeaking && !uiState.isSubmittingEvaluation}
                hintsUsedCount={uiState.hintsUsedCount}
                isRequestingHint={uiState.isRequestingHint}
                isTurnInFlight={uiState.isTurnInFlight}
                inputNotice={uiState.inputNotice}
                sttEngine={uiState.sttEngine}
                sttConnectionStatus={uiState.sttConnectionStatus}
                sttError={uiState.sttError}
                isSttModelReady={uiState.onDeviceDownloadState.status === 'ready'}
                onReconnectStt={actions.reconnectSttSocket}
                onTextChange={actions.onMessageTextChanged}
                onClearText={actions.clearMessageText}
                onInputModeChange={actions.setInputMode}
                onVoiceToggle={actions.toggleRecording}
                onSendClick={actions.sendMessage}
                onHintClick={actions.openHintConfirmDialog}
                isGuideActive={uiState.isGuideActive}
              />
            </>
          ) : null}
        </div>
      </div>

      {/* Sheets & dialogs */}
      <ObjectiveSheet visible={uiState.showObjectiveSheet} stage={stage} onDismiss={actions.closeObjectiveSheet} />
      <LanguageLevelSheet
        visible={uiState.showLanguageLevelSheet}
        userLevel={uiState.userLevel}
        onDismiss={actions.closeLanguageLevelSheet}
      />
      <ChatSettingsSheet
        visible={uiState.showSettingsSheet}
        currentEngine={uiState.sttEngine}
        connectionStatus={uiState.sttConnectionStatus}
        onDeviceDownloadState={uiState.onDeviceDownloadState}
        onReconnect={actions.reconnectSttSocket}
        onDismiss={() => actions.setSettingsSheetVisible(false)}
      />
      <OnDeviceModelDownloadDialog
        visible={uiState.showModelDownloadDialog}
        downloadState={uiState.onDeviceDownloadState}
        onStartDownload={actions.startOnDeviceModelDownload}
        onCancel={actions.cancelOnDeviceModelDownload}
      />
      <Suspense fallback={null}>
        {uiState.showWordSelectorSheet ? (
          <WordTokenSelectorSheet
            visible
            sentence={uiState.wordSelectorSentence}
            onDismiss={actions.closeWordSelector}
            onWordSelected={actions.lookupWord}
          />
        ) : null}
        {uiState.showDictionarySheet ? (
          <DictionaryDetailSheet
            visible
            targetWord={uiState.dictionaryTargetWord}
            entry={uiState.dictionaryEntry}
            isLoading={uiState.isDictionaryLoading}
            errorMessage={uiState.dictionaryError}
            isInvalidWordError={uiState.isDictionaryInvalidWord}
            isAudioPlaying={uiState.isDictionaryAudioPlaying}
            isAddedToLeitner={uiState.isCardAddedToLeitner}
            isAddingToLeitner={uiState.isAddingCardToLeitner}
            onDismiss={actions.closeDictionarySheet}
            onRetry={actions.retryDictionaryLookup}
            onPlayAudio={actions.playDictionaryAudio}
            onStopAudio={actions.stopDictionaryAudio}
            onAddToLeitner={actions.addCardToLeitner}
          />
        ) : null}
      </Suspense>
      <HintConfirmDialog
        visible={uiState.showHintConfirmDialog}
        hintsUsedCount={uiState.hintsUsedCount}
        onConfirm={() => {
          actions.closeHintConfirmDialog();
          actions.requestHint();
        }}
        onDismiss={actions.closeHintConfirmDialog}
      />
      <MicPermissionDialog
        visible={uiState.showMicPermissionDialog}
        isPermanentlyDenied={uiState.isMicPermissionPermanentlyDenied}
        onGrant={actions.requestMicrophonePermission}
        onDismiss={actions.dismissMicPermissionDialog}
      />
      <ChatExitConfirmDialog
        visible={uiState.showExitConfirmDialog}
        isFinishAction={uiState.exitConfirmIsFinishAction}
        turnsCount={uiState.turnsCount}
        onConfirmFinish={actions.confirmFinish}
        onConfirmExit={actions.confirmExitWithoutSave}
        onDismiss={actions.closeExitConfirmDialog}
      />
      {uiState.evaluationSession ? (
        <Suspense fallback={null}>
        <FinishConversationDialog
          visible
          evaluation={uiState.evaluationSession}
          onRetrySave={actions.submitEvaluation}
          isRetryingSave={uiState.isSubmittingEvaluation}
          onContinueChatting={actions.continueChattingAfterFinish}
          onReplayStage={actions.replayStage}
          onConfirmAndNext={() => {
            actions.dismissFinishConfirmDialog();
            onNavigateBack();
          }}
          onDismissRequest={actions.continueChattingAfterFinish}
          onExitWithoutSave={() => {
            actions.dismissFinishConfirmDialog();
            onNavigateBack();
          }}
        />
        </Suspense>
      ) : null}

      {uiState.toastMessage ? (
        <div
          className={uiState.toastIsError ? 'chat-screen__toast chat-screen__toast--error' : 'chat-screen__toast'}
          role={uiState.toastIsError ? 'alert' : 'status'}
        >
          {uiState.toastIsError ? (
            <WarningGlyph />
          ) : (
            <DoneIcon style={{ width: '16px', height: '16px', color: '#64D2FF' }} />
          )}
          <GameText size={13} bold>
            {uiState.toastMessage}
          </GameText>
        </div>
      ) : null}

      <AppGuideHost
        visible={uiState.isGuideActive}
        steps={buildGuideSteps()}
        stepIndex={uiState.guideStepIndex}
        onNext={actions.nextGuideStep}
        onPrevious={undefined}
        onSkip={actions.dismissGuide}
      />
    </div>
  );
}

function findLastUserUid(messages: readonly ChatMessage[]): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message && message.kind === 'user') return message.uid;
  }
  return null;
}

function WarningGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={22} height={22} fill="none" aria-hidden="true" style={{ color: 'currentColor' }}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="12" cy="16.4" r="1.05" fill="currentColor" />
    </svg>
  );
}

function LoadingState() {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '20px',
        padding: '24px 16px',
      }}
      role="status"
      aria-live="polite"
    >
      <div
        dir="ltr"
        aria-hidden="true"
        style={{
          width: '100%',
          maxWidth: '420px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          opacity: 0.55,
        }}
      >
        <div
          style={{
            alignSelf: 'flex-start',
            width: '68%',
            height: '44px',
            borderRadius: '20px 20px 20px 6px',
            background: 'var(--game-surface-item-bg)',
            border: '1px solid var(--game-stroke)',
          }}
        />
        <div
          style={{
            alignSelf: 'flex-end',
            width: '54%',
            height: '40px',
            borderRadius: '20px 20px 6px 20px',
            background: 'color-mix(in srgb, #0A84FF 16%, transparent)',
            border: '1px solid color-mix(in srgb, #0A84FF 28%, transparent)',
          }}
        />
      </div>
      <GlassCard tone="blue" borderRadius={22} style={{ width: 'auto', padding: '14px 22px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
          <LoaderGooeyBlobs size={14} color="#0A84FF" />
          <GameText size={14} color="var(--game-text-secondary)">
            در حال آماده‌سازی گفتگو…
          </GameText>
        </div>
      </GlassCard>
    </div>
  );
}

function StageLoadErrorState({
  title,
  message,
  onRetry,
  onBack,
}: {
  readonly title: string;
  readonly message: string;
  readonly onRetry: () => void;
  readonly onBack: () => void;
}) {
  return (
    <div className="chat-error-center" dir="rtl" role="alert">
      <div className="chat-error-card">
        <div className="chat-error-card__icon" aria-hidden="true">
          <WarningGlyph />
        </div>
        <GameText size={16} bold color="var(--game-text-primary)" dir="rtl">
          {title}
        </GameText>
        <GameText size={13} lineHeight={22} align="center" color="var(--game-text-secondary)" dir="rtl">
          {message}
        </GameText>
        <div className="chat-error-card__actions" dir="rtl">
          <button type="button" className="chat-error-btn chat-error-btn--primary ai-pressable" onClick={onRetry}>
            <RefreshIcon style={{ width: '15px', height: '15px' }} />
            <span>تلاش مجدد</span>
          </button>
          <button type="button" className="chat-error-btn chat-error-btn--secondary ai-pressable" onClick={onBack}>
            <span>بازگشت</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function YourTurnState({
  characterName,
  avatarUrl,
}: {
  readonly characterName: string;
  readonly avatarUrl: string | null;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '48px' }}>
      <GlassCard tone="blue" borderRadius={26} style={{ maxWidth: '360px', padding: '24px 22px' }}>
        <div
          dir="rtl"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <GameAvatar name={characterName} imageUrl={avatarUrl} size={58} ringColor="#0A84FF" />
          <GameText size={18} bold>
            نوبت توئه!
          </GameText>
          <GameText size={13} lineHeight={22} align="center" color="var(--game-text-secondary)">
            {characterName} منتظرته! اولین جمله رو به انگلیسی بگو تا شروع کنیم.
          </GameText>
        </div>
      </GlassCard>
    </div>
  );
}

function TypingBubble({
  characterName,
  avatarUrl,
}: {
  readonly characterName: string;
  readonly avatarUrl: string | null;
}) {
  return (
    <div dir="ltr" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <div className="chat-avatar-responding">
        <GameAvatar name={characterName} imageUrl={avatarUrl} size={36} ringColor="rgba(56, 189, 248, 0.7)" />
      </div>
      <div className="chat-ai-bubble chat-ai-bubble--responding">
        <AiThinkingStatus characterName={characterName} />
      </div>
    </div>
  );
}
