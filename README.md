# PixelReplay — 16×16 Pixel Art Studio

Pure Vanilla HTML, CSS and JavaScript pixel editor. The editable board is 256 DOM elements in a CSS Grid; Canvas is used only for optional PNG export.

## Run
Open `index.html` directly or with VS Code Live Server. No install/build step and no external requests.

## Features
- 16×16 grid with event delegation on the parent grid.
- Click and drag painting; one continuous stroke is one undoable action.
- Color palette, custom color picker and eraser.
- Undo/Redo with Ctrl/Cmd+Z and Ctrl/Cmd+Y.
- New edits clear the redo stack.
- Replay at 1×, 2× and 4×; editing and Clear Board are disabled during playback.
- LocalStorage persistence for board, undo/redo stacks and chronological action log.
- Clear Board is undoable; optional PNG export.
- Responsive interface.

## Question 01 — What is pushed to undoStack for a five-cell drag?
`begin()` creates one in-progress stroke object containing the selected color, a `changes` array and pointer ID. Each first visit to a cell adds `{ index, before, after }`. For example, painting five previously blank cells coral creates one action:

```js
{
  type: "stroke",
  changes: [
    { index: 37, before: null, after: "#F26B5B" },
    { index: 38, before: null, after: "#F26B5B" },
    { index: 39, before: null, after: "#F26B5B" },
    { index: 40, before: null, after: "#F26B5B" },
    { index: 41, before: null, after: "#F26B5B" }
  ]
}
```

The actual indices depend on the cells painted. The `visited` Set stores indices already encountered during the current drag. `visit()` exits if an index is already in that Set, so a cell revisited during the same stroke cannot overwrite its original `before` color or add a duplicate record. `finish()` closes the stroke and `record()` pushes exactly one action to `undoStack`, clears `redoStack`, and appends the action to `actionLog`. Undo appends an inverse change action to the replay log, and Redo appends the forward action, so replay reflects the final edit sequence rather than restoring pixels that were later undone.

## Question 02 — Does replay read undoStack or a separate log?
Replay reads from `actionLog`, a chronological list separate from the undo/redo stacks. Each completed edit stores its changed cell indices and before/after colors. `replay()` clears the visible board and `step()` applies one action at a time using `setTimeout`.

- Changing speed updates `speed`, cancels the currently pending timer, and schedules the next step using the new delay (`INTERVAL / speed`).
- Stop Replay cancels the pending timer, restores the board to the snapshot taken when replay started, and unlocks the grid.
- Clear Board is disabled during replay, so the current replay sequence cannot be changed mid-playback.
- Replay does not mutate the undo/redo stacks or action log. Undo and Redo are recorded as inverse/forward entries in `actionLog`, so replay follows the same visible changes that produced the current board.

A Clear Board operation is recorded as one action containing each colored cell changing to `null`.

## Test checklist
- [ ] Paint one cell; undo and redo it.
- [ ] Drag over five cells; one undo removes the full stroke.
- [ ] Revisit a cell during a drag; it appears only once in the action.
- [ ] Undo, make a new edit, and verify Redo is cleared.
- [ ] Release the pointer outside the grid.
- [ ] Reload and verify artwork and history persist.
- [ ] Replay at 1×, 2× and 4×; confirm editing is disabled.
- [ ] Change speed during replay; next step follows the new speed.
- [ ] Confirm Clear Board is disabled during replay and undoable otherwise.
- [ ] Test Ctrl/Cmd+Z and Ctrl/Cmd+Y.
- [ ] Check browser console and test a narrow/mobile viewport.
- [ ] Add real screenshots or a screen recording to this README.

## Screenshots

1. Editor

![Full page editor](screenshots/FullPage.png)

2. Eraser and custom colors

![Eraser tool](screenshots/Eraser.png)

3. Undo / Redo history

![History count](screenshots/HistoryCount.png)

4. Replay in progress

![Replay running](screenshots/PlaybackStopped.png)

5. Replay complete

![Replay complete](screenshots/PlaybackProgress.png)

6. Mobile view

![Mobile layout](screenshots/Mobile.png)

7. Clean console

![No console errors](screenshots/Console.png)

## Screen Recording
[![Demo](screenshots/Demo.mp4)](https://github.com/user-attachments/assets/86a91b22-8a6b-4572-b9d8-c32a25a620cc
)

## Live Demo
Live site:  https://antara36.github.io/PixelReplay/

## Source Code
https://github.com/antara36/PixelReplay.git

## Deploying Your Own Copy
1. Fork or clone this repository.
2. Go to **Settings → Pages** in your GitHub repository.
3. Under **Branch**, select `main` and `/ (root)`, then click **Save**.
