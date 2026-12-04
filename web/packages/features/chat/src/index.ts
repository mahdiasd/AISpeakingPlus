/** Public surface of the isolated `@aispeaking/feature-chat` vertical slice. */

export type {
  ChatEffect,
  ChatInputMode,
  ChatUiState,
  UseChatControllerDeps,
} from './ChatContract.js';
export {
  buildGuideSteps,
  CHAT_GUIDE_KEY,
  createInitialChatState,
  DEFAULT_USER_LEVEL,
  deriveIsAtBottom,
  toggleTokenSelection,
  tokenizeSentence,
} from './ChatContract.js';
export { useChatController } from './useChatController.js';
export type { WebAudioPlaybackEngineOptions } from './audio/WebAudioPlaybackEngine.js';
export { WebAudioPlaybackEngine } from './audio/WebAudioPlaybackEngine.js';
export type { WebSpeechRecorderCallbacks, WebSpeechRecorderOptions } from './audio/WebSpeechRecorder.js';
export {
  computeRms,
  downsampleBuffer,
  encodeWav,
  extractRecognitionText,
  floatToPcm16,
  hasBrowserSpeechSupport,
  isIOSDevice,
  SILENCE_TIMEOUT_MS,
  SilenceTimer,
  TARGET_SAMPLE_RATE,
  VOICE_RMS_THRESHOLD,
  WebSpeechRecorder,
} from './audio/WebSpeechRecorder.js';

export type { ChatToolbarProps } from './components/ChatToolbar.js';
export { ChatToolbar } from './components/ChatToolbar.js';
export type { UserChatItemProps } from './components/UserChatItem.js';
export { UserChatItem } from './components/UserChatItem.js';
export type { AiChatItemProps } from './components/AiChatItem.js';
export { AiChatItem } from './components/AiChatItem.js';
export type { ChatBottomBarProps } from './components/ChatBottomBar.js';
export { ChatBottomBar } from './components/ChatBottomBar.js';
export type { HintSuggestionCueProps } from './components/HintSuggestionCue.js';
export { HintSuggestionCue } from './components/HintSuggestionCue.js';
export type { HintConfirmDialogProps } from './components/HintConfirmDialog.js';
export { HintConfirmDialog } from './components/HintConfirmDialog.js';
export type { ObjectiveSheetProps } from './components/ObjectiveSheet.js';
export { ObjectiveSheet } from './components/ObjectiveSheet.js';
export type { LanguageLevelSheetProps } from './components/LanguageLevelSheet.js';
export { LanguageLevelSheet } from './components/LanguageLevelSheet.js';
export type { ChatSettingsSheetProps } from './components/ChatSettingsSheet.js';
export { ChatSettingsSheet } from './components/ChatSettingsSheet.js';
export type { MicPermissionDialogProps } from './components/MicPermissionDialog.js';
export { MicPermissionDialog } from './components/MicPermissionDialog.js';
export type { ChatExitConfirmDialogProps } from './components/ChatExitConfirmDialog.js';
export { ChatExitConfirmDialog } from './components/ChatExitConfirmDialog.js';
export type { FinishConversationDialogProps } from './components/FinishConversationDialog.js';
export { FinishConversationDialog } from './components/FinishConversationDialog.js';
export type { WordTokenSelectorSheetProps } from './components/WordTokenSelectorSheet.js';
export { WordTokenSelectorSheet } from './components/WordTokenSelectorSheet.js';

export type { ChatScreenProps } from './ChatScreen.js';
export { ChatScreen } from './ChatScreen.js';
