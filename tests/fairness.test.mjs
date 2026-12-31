import test from 'node:test';
import assert from 'node:assert/strict';
import { makeStairs, seeded } from '../logic.mjs';

const SEED_COUNT = 10_000;
const STAIR_COUNT = 400;

function* sampledSeeds() {
  const random = seeded(20261231);
  for (let i = 0; i < SEED_COUNT; i++) {
    yield Math.floor(random() * 0x1_0000_0000);
  }
}

test('adjacent stair lanes differ by at most one across many seeds', () => {
  for (const seed of sampledSeeds()) {
    const stairs = makeStairs(STAIR_COUNT, seed);
    for (let i = 1; i < stairs.length; i++) {
      assert.ok(
        Math.abs(stairs[i].lane - stairs[i - 1].lane) <= 1,
        `lane jump at stair ${i} for seed ${seed}`,
      );
    }
  }
});

test('the first five stairs are plain across many seeds', () => {
  for (const seed of sampledSeeds()) {
    assert.ok(
      makeStairs(STAIR_COUNT, seed).slice(0, 5).every(stair => stair.kind === 'plain'),
      `non-plain opening for seed ${seed}`,
    );
  }
});

test('400-stair hazard density stays in the measured band', () => {
  let minDensity = 1;
  let maxDensity = 0;

  for (const seed of sampledSeeds()) {
    const stairs = makeStairs(STAIR_COUNT, seed);
    const hazards = stairs.filter(stair =>
      ['cracked', 'banana', 'spike'].includes(stair.kind),
    ).length;
    const density = hazards / STAIR_COUNT;
    minDensity = Math.min(minDensity, density);
    maxDensity = Math.max(maxDensity, density);
  }

  // Observed over 10,000 sampled seeds: 19.5% to 29.25%.
  assert.ok(minDensity >= 0.18, `minimum density was ${minDensity}`);
  assert.ok(maxDensity <= 0.31, `maximum density was ${maxDensity}`);
});

test('aura orbs do not leave long gaps across many seeds', () => {
  let longestGap = 0;

  for (const seed of sampledSeeds()) {
    const stairs = makeStairs(STAIR_COUNT, seed);
    let gap = 0;
    for (const stair of stairs) {
      if (stair.kind === 'aura') gap = 0;
      else {
        gap++;
        longestGap = Math.max(longestGap, gap);
      }
    }
  }

  // The longest observed gap over 10,000 sampled seeds was 65 stairs.
  assert.ok(longestGap <= 80, `longest orb-free gap was ${longestGap}`);
});
