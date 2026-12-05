import { describe, expect, it } from 'vitest';
import {
  collisionKey,
  containsApiReservedWord,
  invalidFolderNameReason,
  isPortableName,
  isReservedName,
} from './names.ts';

describe('collisionKey', () => {
  it('ignores case, spaces, invisible characters and dash variants', () => {
    expect(collisionKey('Deploy')).toBe(collisionKey('deploy'));
    expect(collisionKey('de ploy')).toBe(collisionKey('deploy'));
    expect(collisionKey('de\u200Bploy')).toBe(collisionKey('deploy'));
    expect(collisionKey('my\u2013skill')).toBe(collisionKey('my-skill'));
    expect(collisionKey('ｄｅｐｌｏｙ')).toBe(collisionKey('deploy'));
  });
});

describe('invalidFolderNameReason', () => {
  it('accepts normal names', () => {
    expect(invalidFolderNameReason('my-skill')).toBeUndefined();
    expect(invalidFolderNameReason('My Skill')).toBeUndefined();
  });

  it('rejects names Claude Code will not load', () => {
    expect(invalidFolderNameReason('a<b')).toBeDefined();
    expect(invalidFolderNameReason(' lead')).toBeDefined();
    expect(invalidFolderNameReason('two  spaces')).toBeDefined();
    expect(invalidFolderNameReason('zero\u200Bwidth')).toBeDefined();
    expect(invalidFolderNameReason('nb\u00A0sp')).toBeDefined();
  });
});

describe('name rules', () => {
  it('checks the portable name format', () => {
    expect(isPortableName('pdf-tools')).toBe(true);
    expect(isPortableName('PDF')).toBe(false);
    expect(isPortableName('a--b')).toBe(false);
    expect(isPortableName('-a')).toBe(false);
    expect(isPortableName('a'.repeat(65))).toBe(false);
  });

  it('flags reserved names', () => {
    expect(isReservedName('anthropic-skills')).toBe(true);
    expect(isReservedName('my-skill')).toBe(false);
    expect(containsApiReservedWord('claude-helper')).toBe(true);
  });
});
