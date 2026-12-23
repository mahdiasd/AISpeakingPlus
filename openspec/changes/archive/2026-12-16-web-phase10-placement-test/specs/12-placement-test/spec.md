# Spec Delta: 12-placement-test (React Web Placement Test)

## ADDED Requirements

### Requirement: React Web Placement Test Header and Exit Guard
The web client SHALL render `/placement-test` in full RTL (`dir="rtl"`) with `AppBackButton` at top-right (pointing right `>`), centered title `"آزمون تعیین سطح انگلیسی"`, and an `"اتمام آزمون"` pill at top-left during an active quiz. Tapping back during an active quiz SHALL open `PlacementExitConfirmDialog` (`"از آزمون تعیین سطح خارج میشی؟"`).

#### Scenario: Attempting to leave an active placement quiz
- **WHEN** the user has loaded questions without an evaluation result and clicks `AppBackButton`
- **THEN** the client opens `PlacementExitConfirmDialog` and only navigates back if the user confirms `"خروج"`

#### Scenario: Leaving after evaluation or on empty/error state
- **WHEN** `evaluationResult` is present or `questions` is empty and the user clicks `AppBackButton`
- **THEN** the client navigates back immediately without showing the exit confirmation dialog

### Requirement: React Web Paged Quiz, BiDi Isolation, and Progress Tracking
The web client SHALL display a `PlacementProgressBar` (`"سوال {n} از {total}"`, `"{answeredCount} پاسخ‌داده‌شده"`, animated gradient bar) and a single-question slide view (`QuestionSlideCard`) supporting previous/next buttons and keyboard/swipe navigation. English question prompts and `OptionSelectableCard` rows (`A`–`D`) SHALL be isolated with `dir="ltr"` and `unicode-bidi: isolate`.

#### Scenario: Selecting an option and navigating between questions
- **WHEN** the user selects an option on question 1 and clicks `"بعدی"` (or swipes/uses arrow navigation)
- **THEN** the selection is preserved in `selectedAnswers`, `answeredCount` increments, and the view advances to question 2 with `"قبلی"` enabled

#### Scenario: Rendering English question and options inside RTL layout
- **WHEN** a placement question is displayed on `/placement-test`
- **THEN** the CEFR level pill (`سطح {level}`) and prompt label remain RTL while the English question text and option cards render in isolated LTR without punctuation or badge reversal

### Requirement: React Web Early Finish and Submission Error Recovery
The web client SHALL allow early completion via the top-left `"اتمام آزمون"` pill or the bottom helper link `"نمی‌تونی به بقیه سوالات جواب بدی؟ اتمام آزمون"`, opening `PlacementEarlyFinishDialog`. On `POST /api/v2/placement/evaluate` failure, the client SHALL preserve all `selectedAnswers` and let the user retry submission.

#### Scenario: Confirming early finish before the last question
- **WHEN** the user opens `PlacementEarlyFinishDialog` and clicks `"ثبت و محاسبه نتیجه آزمون"`
- **THEN** the client submits `sessionId` and all collected `selectedAnswers` to `POST /api/v2/placement/evaluate`

#### Scenario: Handling evaluation network failure without losing answers
- **WHEN** `POST /api/v2/placement/evaluate` fails due to a network or server error
- **THEN** the client displays the Persian error message and keeps the user on the quiz with all selected answers intact for immediate retry

### Requirement: React Web Placement Result and Itemized Question Review
Upon evaluation success, the web client SHALL render `PlacementResultView` with a circular CEFR gradient badge (`A1`–`C1`), `"سطحت مشخص شد! 🎉"`, `levelTitleFa`, `descriptionFa`, and 3-column stats (`scorePercent٪`, `correctCount از totalCount`, `wrongCount`). Clicking `"مرور سوالات و پاسخ‌ها"` SHALL open `QuestionReviewDialog`.

#### Scenario: Viewing results and inspecting itemized review
- **WHEN** evaluation succeeds and the user clicks `"مرور سوالات و پاسخ‌ها"`
- **THEN** `QuestionReviewDialog` displays each question's CEFR level, `"پاسخ صحیح"` or `"پاسخ اشتباه"` badge, user's selected option (or `"(پاسخ نداده‌اید)"`), and the correct option when wrong

#### Scenario: Retaking or finishing the placement test
- **WHEN** the user clicks `"آزمون دوباره"` or `"ثبت و بازگشت"` on `PlacementResultView`
- **THEN** `"آزمون دوباره"` clears prior answers/results and fetches a fresh session from `GET /api/v2/placement/questions`, while `"ثبت و بازگشت"` navigates back to the previous route
