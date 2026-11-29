# 12-placement-test Specification

## Purpose

Defines the English placement test workflow, including stratified 20-question session generation (A1–C1), paged answering with early finish, server-side CEFR evaluation, profile level sync, and itemized question review.

## Requirements

### Requirement: Stratified 20-Question Session Generation
The server SHALL generate a 20-question placement session on `GET /api/v2/placement/questions` (4 randomized questions per CEFR band from A1 to C1) with shuffled options and without exposing correct answers, supporting both authenticated users and guests (`optional = true`).

#### Scenario: Fetching placement test questions
- **WHEN** a logged-in or guest user opens `PlacementTestScreen` and the client requests `GET /api/v2/placement/questions`
- **THEN** the server persists a unique `sessionId` (`sess_<UUID>`) and returns 20 questions without answer keys

### Requirement: Interactive Quiz Navigation and Early Finish
The client SHALL support option selection per question, forward/backward page navigation, exit confirmation (`PlacementExitConfirmDialog`), and early test completion (`PlacementEarlyFinishDialog`).

#### Scenario: Confirming early test completion
- **WHEN** a user triggers early finish before answering all questions and confirms in `PlacementEarlyFinishDialog`
- **THEN** the client submits the answers collected so far to the server for evaluation

### Requirement: CEFR Evaluation, Profile Sync, and Question Review
The server SHALL evaluate submitted answers on `POST /api/v2/placement/evaluate`, assign a CEFR level (`C1` if score >= 85% and C1 >= 3; `B2` if >= 70% and B2 >= 3; `B1` if >= 55% and B1 >= 2; `A2` if >= 35% and A2 >= 2; else `A1`), persist the level to `UserTable` for logged-in users, and return itemized `reviewItems`.

#### Scenario: Evaluating submission and reviewing answers
- **WHEN** a user submits the test and receives `PlacementEvaluationResponseServerDto`
- **THEN** the client renders `PlacementResultView` with the assigned CEFR level and Persian summary, and enables inspecting `QuestionReviewDialog`
