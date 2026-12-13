import test from 'node:test';
import assert from 'node:assert/strict';
import { compareSkills, detectSkills } from './resumeMatch.mjs';

test('counts unique skills and recognizes aliases', () => {
  const required = detectSkills('Java, Spring Boot, SQL, AWS, Java');
  const result = compareSkills(required, 'Java Spring-Boot Amazon Web Services');
  assert.equal(result.score, 75);
  assert.deepEqual(result.missing, ['SQL']);
});

test('avoids substring matches and preserves punctuation', () => {
  assert.equal(compareSkills(['Java', 'SQL', 'Git'], 'JavaScript MySQL GitHub').score, 0);
  assert.equal(compareSkills(['C++', 'C#', '.NET'], 'C#, .NET and C++').score, 100);
});

test('no detected requirements gives no score', () => {
  assert.equal(compareSkills(detectSkills('Graduate trainee'), 'Java').score, null);
});
