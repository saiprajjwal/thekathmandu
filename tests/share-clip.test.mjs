import test from 'node:test';
import assert from 'node:assert/strict';
import { pickMime, extFor, outroAt, CLIP } from '../src/modules/share-clip.js';

test('prefers MP4 so clips post anywhere, falls back to WebM, or none', () => {
  assert.match(pickMime(t => t.startsWith('video/mp4')), /^video\/mp4/);
  assert.match(pickMime(t => t.startsWith('video/webm')), /^video\/webm/);
  assert.equal(pickMime(() => false), null);
  assert.equal(extFor('video/mp4;codecs=avc1'), 'mp4');
  assert.equal(extFor('video/webm'), 'webm');
});
test('closing title fades in over the last moments of the clip', () => {
  assert.equal(outroAt(0), 0);
  assert.equal(outroAt(CLIP.seconds - CLIP.outro), 0);
  assert.ok(Math.abs(outroAt(CLIP.seconds) - 1) < 1e-9);
  assert.ok(outroAt(CLIP.seconds - CLIP.outro / 2) > .4);
});
test('clip is vertical for Reels and TikTok', () => assert.ok(CLIP.height / CLIP.width > 1.7));
