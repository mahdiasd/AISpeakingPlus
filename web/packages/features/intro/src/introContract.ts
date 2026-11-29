export type IntroEntrySource = 'splash' | 'profile';

export const DEFAULT_INTRO_VIDEO_URL = '/resources/video/intro.mp4?v=3';

export interface IntroUiState {
  readonly source: IntroEntrySource;
  readonly isPlayingVideo: boolean;
  readonly videoUrl: string;
}

export type IntroIntent =
  | { readonly type: 'START_PLAYBACK' }
  | { readonly type: 'VIDEO_ENDED' }
  | { readonly type: 'VIDEO_ERROR' }
  | { readonly type: 'SKIP' }
  | { readonly type: 'BACK' };

export type IntroEffect =
  | { readonly type: 'NAVIGATE_TO_MAIN' }
  | { readonly type: 'NAVIGATE_BACK' };
