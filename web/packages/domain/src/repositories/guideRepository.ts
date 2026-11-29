export interface GuideRepository {
  isGuideCompleted(key: string): boolean;
  markGuideCompleted(key: string): void;
}
