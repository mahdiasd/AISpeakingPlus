export const queryKeys = {
  accessTier: ['accessTier'] as const,
  home: {
    all: ['home'] as const,
    stages: ['home', 'stages'] as const,
    hud: ['home', 'hud'] as const,
  },
  stages: {
    all: ['stages'] as const,
    list: ['stages', 'list'] as const,
    detail: (stageId: string) => ['stages', 'detail', stageId] as const,
  },
  user: {
    all: ['user'] as const,
    profile: ['user', 'profile'] as const,
  },
  subscription: {
    all: ['subscription'] as const,
    status: ['subscription', 'status'] as const,
  },
  leitner: {
    all: ['leitner'] as const,
    dueCount: ['leitner', 'dueCount'] as const,
  },
} as const;
