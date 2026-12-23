# Layout: which space goes where, and what changes with width

Consult this when a review or redesign has to choose a spacing value, decide how
a screen adapts to another width, or lay out panes. It adds to `rubric.md`
section 3 and to `admin-rubric.md` rows P1-P12 and R1-R5; where they differ,
those win, and the project's own tokens win over both.

Read from the vendor pages on 2026-12-22 and 2026-12-23. Keys: HIG Apple, M3
Material 3, F2 Fluent 2, CDS Carbon, ADS Atlassian, ANT Ant Design. URLs are in
`sources.md`.

## Pick the value by the relation, not by eye

| Space   | Use it for                                                                                                                                          | Source |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 0-8px   | Small icon to its text, padding of badges, icon buttons, inputs and table cells, buttons in a group, card title to its description, trigger to menu | ADS    |
| 12-24px | Padding of cards and larger components, avatar or large icon to content, vertical space between the elements of a card                              | ADS    |
| 32-80px | Page-level layout: between sections, top of page to header                                                                                          | ADS    |

- Published scales agree on the 4 and 8 steps and differ on the rest. CDS: 2, 4,
  8, 12, 16, 24, 32, 40, 48, 64, 80, 96, 160. ADS: 0, 2, 4, 6, 8, 12, 16, 20,
  24, 32, 40, 48, 64, 80. F2 also has 10, 28, 36, 52 and 56. Use the project's.
- 2, 6 and 10px are corrections, not steps: F2 has them to offset the padding
  built into an icon so it still lands on the grid. Anywhere else, treat one as
  drift.
- The parent owns the gap (`gap`, a stack); children carry no outer margin
  (CDS). A hidden child then leaves no hole. An invisible one still does: a
  hover-only icon kept in the flow with `opacity: 0` pushes its neighbours, so
  put it last in the row or take it out of the flow.
- The same relation gets the same space everywhere. More space around one thing
  makes it more important (F2, M3).
- Space above a heading shrinks as the heading level goes down (CDS).
- One section may be dense; a whole page of dense sections may not (CDS).

## What to decide at each width

Go by the space the window has, not by device or orientation (HIG, M3). Check
the smallest and the largest first, then larger text and the longest language
(HIG).

M3 breakpoints in dp: compact under 600, medium 600-839, expanded 840-1199,
large 1200-1599, extra-large 1600 and up. Answer five questions at each one:

1. **Reveal:** what was hidden and now fits?
2. **Divide:** does one pane become two?
3. **Resize:** what grows, and what stays fixed?
4. **Reposition:** what moves to stay reachable?
5. **Swap:** which component becomes an equivalent one (bottom bar to rail)?
   Never swap for a different function, such as a button for a menu.

- Every function exists at every width; only how much is visible changes (HIG).
- When spacing changes with width, move one whole step on the scale (CDS: 16px
  at 1440 to 8px at 768), not to a value in between.
- With larger text, rows grow and side-by-side items stack. Nothing is cropped
  or overlaps (HIG).
- Density is the user's choice; a breakpoint never changes it. It removes height
  and vertical padding in 4dp steps and leaves text size and target size alone
  (M3).

## Panes

- **List and detail** when the detail stands alone, as in a mailbox.
  **Supporting pane** when its content means nothing without the main one, which
  keeps about two thirds of the width (M3).
- One pane at a time below 840dp unless both are sparse, two from there, never
  more than three. At least one is flexible; fixed ones are 360 or 412dp (M3).
- The back button shows only with a single pane, the selected row only with two.
  Two panes with nothing selected show a placeholder (M3).
- Going from two panes to one shows the detail. The list keeps the selected row
  in view, and the detail keeps its scroll and state (M3).
- A width the user drags survives a restart and a breakpoint change (M3).
- Focus order follows visual order. Closing a modal pane returns focus to what
  opened it (M3).
- On macOS, nothing critical sits at the bottom edge of a window, which people
  often drag below the screen (HIG).

## Where the sources disagree

- **Reading measure:** M3 says 40-60 characters, our rubrics 60-80 and 65-75.
  Keep ours; accept 40-60 in a narrow pane.
- **Touch target:** 44 (HIG, F2 on iOS and web) or 48 (M3, F2 on Android). The
  floor for a pointer is WCAG's 24.
- **Same gap everywhere:** CDS wants it strict; F2 says to correct it by eye
  when the content is visually lighter or heavier. Correct with a value on the
  scale.

## What codeality-ui measures of this (0.12.0)

- `icon-text-gap`: a control's leading icon more than 16px from its label.
- `see-through-layer`: page text showing through a pinned bar without blur.
- `text-clipped`: also a clipped box lower than one line of its text.
- Larger text: list a viewport twice, once with `"textScale": 2`. Every rule
  then runs on the enlarged page, and `text-scale-ignored` reports a page that
  does not respond. It found the most defects of the four.

Panes, density, hierarchy and which control exists at which width stay a review
by eye.

## Seen in use

Vexa, 2026-12-23. The first three came from reading screenshots, not from a
measurement. `codeality-ui` 0.12.0 added a rule for the first and the third:

- A card in an overflowing flex column shrank to its `min-height` and cut its
  second line in half. Rows of a scrolling column need `shrink-0`.
- An invisible hover icon before a name pushed it 1rem off the line below.
- Labels over a 70% tint let the scrolling text show through. Controls that
  float over content need a nearly opaque surface.
- Half-pixel sizes (10.5, 11.5, 12.5) sat beside whole ones, giving 9-12 sizes
  per screen; rounding them removed two or three with no visible loss.
