import { QueryClient } from '@tanstack/react-query';
import { queryKeys } from '@aispeaking/domain';

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export const appQueryClient = createAppQueryClient();

export function invalidateAfterStageComplete(queryClient: QueryClient = appQueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.home.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.stages.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.user.profile }),
  ]);
}

export function invalidateAfterAuthChange(queryClient: QueryClient = appQueryClient) {
  return queryClient.resetQueries();
}

export function clearAllQueriesOnLogout(queryClient: QueryClient = appQueryClient) {
  queryClient.clear();
}

export function invalidateAfterSubscriptionChange(queryClient: QueryClient = appQueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.accessTier }),
    queryClient.invalidateQueries({ queryKey: queryKeys.subscription.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.home.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.stages.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.user.profile }),
  ]);
}

export function invalidateLeitnerHud(queryClient: QueryClient = appQueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.home.hud }),
    queryClient.invalidateQueries({ queryKey: queryKeys.leitner.dueCount }),
  ]);
}
