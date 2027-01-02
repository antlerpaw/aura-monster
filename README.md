# Aura Monster - Stairs Climber

Hand drawn stairs climber by Antler & Paw Labs. The Aura Monster climbs
endless wobbly stairs, farms aura orbs, dodges bananas and spikes, and
tries to stay ahead of Daniel.

Play: https://antlerpaw.github.io/aura-monster/

## How to play

- Phone: tap left / up / right, or swipe on the stairs.
- Desktop: arrow keys, A / W / D, or space for straight up.
- Land on the next stair (the green outline). A wrong lane ends the run.
- Aura orbs restore aura. Cracked steps, bananas and spikes drain it.
  Aura at zero means Daniel wins this one.
- Reach step 30 or a later rank milestone to earn one last-chance save. It
  restores 25 aura on a fatal hit, resets the combo, and can be held only once.
- Fast rhythm steps and long combos score more.
- At 15 combo, bank aura once per run: spend 15 combo for up to 25 aura and
  40 points. Tap the bank button or press B. It is unavailable while paused,
  after the run ends, or at full aura.
- Reach steps 10, 30, 60, 100 and 150 to earn rank milestones. Personal best
  step, score and combo are saved in this browser and shown between runs.
- After a run, the summary shows the result and any new personal records.
  Use “Nowa wyprawa” to start again.
- At steps 30, 60 and 100, choose one run upgrade: stronger aura orbs,
  reduced hazard damage, or extra points per step. Movement pauses until you
  choose, and owned upgrades stay active for the rest of that run.

## News

- 2026-12-27: first release. Hand drawn canvas monster (ink wobble lines,
  aura flame halo, horns, one big eye), seeded stairs, rival Daniel,
  aura meter, combo scoring, phone portrait layout, logic tests.
- 2027-01-01: rank milestones, persistent personal records, and run summaries.
- 2027-01-01: milestone-earned last chance, a one-use automatic aura rescue.
- 2027-01-01: one-use aura bank, converting combo into a controlled recovery.
- 2027-01-01: milestone upgrade choices that change aura, hazard and score rules.

## Development

No build step, no dependencies, no AI graphics, no copied assets - every
line is drawn in code in `index.html`, game rules live in `logic.mjs`.

```sh
node --test "tests/*.test.mjs"
python3 -m http.server 8000
```

AI-assisted development, disclosed honestly. Original code and art.
