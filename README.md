**PS 07**

# QuizCraft
### Online Quiz & Assessment Platform

---

## 1. Project Overview
Build an online quiz platform where registered users can create quizzes, add multiple-choice questions, publish quizzes, and allow participants to attempt them.

The system must automatically evaluate submitted answers and display the results.

## 2. Website Navigation

### Suggested navigation
> Login / Register → Dashboard → Create Quiz → Add Questions → Publish Quiz → Available Quizzes → Attempt Quiz → Submit → Results

### Expected pages
| Page | Description |
| :--- | :--- |
| **Dashboard** | View created and attempted quizzes. |
| **Quiz Creator** | Create and edit quiz information. |
| **Question Manager** | Add, edit, and delete multiple-choice questions. |
| **Available Quizzes** | View quizzes open to participants. |
| **Quiz Attempt** | Answer questions and submit. |
| **Results** | View scores and correct/incorrect answers. |
| **Quiz Analytics** | Allow creators to view participant results. |

## 3. Frontend Requirements
* Display questions one at a time or as a list.
* Show question numbers and answer options clearly.
* Ask for confirmation before submission.
* Show the final score and correct/incorrect answer summary.
* Provide a participant-results table for quiz creators.

## 4. Backend Requirements
* Only quiz creators can edit their own quizzes.
* Store participant answers against the correct quiz attempt.
* Evaluate answers on the backend.
* Prevent duplicate submissions for the same attempt.
* Do not expose correct answers before submission.
* Store scores and submission timestamps.
* Only allow participants to attempt published quizzes.

## 5. Bonus Features (Optional)
* Record each participant's attempt and submission time.
* Add a leaderboard based on scores, using submission time as a tie-breaker.

---

> **Scope note:** Support MCQs and automatic evaluation only. Live proctoring, AI-based evaluation, and complex exam management are not required.
```[cite: 1]
