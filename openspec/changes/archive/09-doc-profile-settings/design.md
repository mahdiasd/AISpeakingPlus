# Design: Profile & Settings

## Client (`feature/profile`)
- `ProfileViewModel` manages `ProfileUiState` and initializes `ThemeController` from `ThemeRepository`.
- UI components in `feature/profile/component/`: `ProfileHeaderCard`, `GuestBannerCard`, `AchievementStatsCard`, `PlacementTestCard`, `SubscriptionCard`, `ThemeSelectionCard`, `SupportCard`, `StoryVideoCard`, plus dialogs/sheets (`AvatarPickerDialog`, `EditNickNameDialog`, `LevelPickerBottomSheet`, `PlacementTestIntroDialog`, `SignOutConfirmDialog`).

## Server (`UserRouting`)
- `/api/v2/user/profile` (`GET` and `PUT`) requires `USER_JWT_NAME` authentication.
- `PUT /api/v2/user/profile` validates `nickName.trim().length in 2..50` and returns `400 Bad Request` on invalid input.
