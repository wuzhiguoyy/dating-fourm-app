import assert from 'node:assert/strict';
import { trimToLength } from '../src/utils/bytes.js';

const expected = 5242880;
const oneByteOver = new Uint8Array(expected + 1).buffer;
const trimmed = trimToLength(oneByteOver, expected);
assert.equal(trimmed.byteLength, expected);
assert.equal(oneByteOver.byteLength, expected + 1);

const exact = new Uint8Array(expected).buffer;
assert.equal(trimToLength(exact, expected), exact);
assert.equal(trimToLength(null, expected), null);

console.log('VIDEO_PART_TRIM_TEST=PASS');
