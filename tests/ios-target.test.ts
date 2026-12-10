import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

/* Vite 8 builds for Safari 16.4 ('baseline-widely-available'): the MapLibre bundle has class static blocks
   (`static{…}`), a SyntaxError on older Safari. The app must not install on iOS < 16.4. */
const MIN_IOS = 16.4;
const TARGET = /IPHONEOS_DEPLOYMENT_TARGET = ([\d.]+);/g;

test(`the iOS app requires iOS ${MIN_IOS}`, () => {
  const project = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');
  const targets = [...project.matchAll(TARGET)].map((m) => Number(m[1]));

  expect(targets.length).toBeGreaterThan(0);
  expect(Math.min(...targets)).toBeGreaterThanOrEqual(MIN_IOS);
});
