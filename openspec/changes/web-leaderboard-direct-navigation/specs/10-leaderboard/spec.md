# Spec Delta: 10-leaderboard

## MODIFIED Requirements

### Requirement: Dedicated Leaderboard Screen Display
The client SHALL navigate directly to and render the leaderboard in a dedicated standalone `LeaderboardScreen` (`/leaderboard`, via `LeaderboardViewModel`), following the Compose layout structure (top bar, top-3 podium, ranked list for 4+, and pinned current-user standing bar) with a glassmorphic (`GlassCard`) visual style, supporting refresh and network error feedback. Clicking any stars/leaderboard trigger (such as `StarsBadgeButton` on `/home` or `/stages`) MUST navigate to `/leaderboard` rather than opening an in-page modal or sheet.

#### Scenario: Navigating to the dedicated leaderboard screen from a stars badge
- **WHEN** the user clicks the stars badge (`StarsBadgeButton`) on `/home` or `/stages`
- **THEN** the client navigates directly to `/leaderboard` without opening a modal dialog or bottom sheet
