# Spec Delta: 05-home

## MODIFIED Requirements

### Requirement: Symmetrical Top HUD and Floating Leitner Pill
Home SHALL render a symmetrical top HUD (top-right profile avatar to `/profile` resolving preset avatar keys via `resolveProfileAvatarUrl` or direct URLs when present, center `RubySubscriptionButton` to `/subscription`, top-left gold stars pill navigating directly to `/leaderboard` without opening an in-page sheet/dialog) and a floating Leitner edge pill with due-count badge navigating to `/leitner`.

#### Scenario: Rendering Top HUD for active subscriber vs non-subscriber
- **WHEN** `currentTier == SUBSCRIBER` with `remainingDays = 40` and `totalStarsEarned = 17`
- **THEN** the Top HUD renders the circular `40px` profile avatar on top-right (loading the resolved avatar image when available), `"۴۰ روز اشتراک"` (or `"اشتراک فعال"`) with gem icon in the center, and `"۱۷"` with star icon on top-left

#### Scenario: Tapping the gold stars pill on Home
- **WHEN** the user clicks the gold stars pill (`StarsBadgeButton`) in the Home Top HUD
- **THEN** Home navigates directly to `/leaderboard` and does NOT open an in-page leaderboard sheet or dialog
