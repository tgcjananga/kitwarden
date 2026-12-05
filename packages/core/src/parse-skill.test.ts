import { describe, expect, it } from 'vitest';
import { lintSkill } from './lint.ts';
import { parseSkill } from './parse-skill.ts';

const codes = (text: string, folder = 'my-skill') => {
  const parsed = parseSkill(text, folder);
  return [...parsed.diagnostics, ...lintSkill(parsed, folder)].map((d) => d.code);
};

describe('parseSkill', () => {
  it('reads name, description and booleans', () => {
    const skill = parseSkill(
      '---\nname: my-skill\ndescription: Does X. Use when Y.\ndisable-model-invocation: yes\n---\n# Body\n',
      'my-skill',
    );
    expect(skill).toMatchObject({
      name: 'my-skill',
      nameSource: 'frontmatter',
      description: 'Does X. Use when Y.',
      descriptionSource: 'frontmatter',
      disableModelInvocation: true,
      userInvocable: true,
      bodyLines: 1,
    });
  });

  it('falls back to the folder name and first body line', () => {
    const skill = parseSkill('First line of body\nmore', 'deploy');
    expect(skill).toMatchObject({
      name: 'deploy',
      nameSource: 'folder',
      description: 'First line of body',
      descriptionSource: 'body',
      hasFrontmatter: false,
    });
  });

  it('still loads with no fields when YAML is broken', () => {
    const skill = parseSkill('---\nname: [unclosed\n---\nBody', 'deploy');
    expect(skill.name).toBe('deploy');
    expect(skill.fields).toEqual({});
    expect(skill.diagnostics[0]?.code).toBe('yaml-invalid');
  });

  it('reports invalid booleans', () => {
    expect(codes('---\ndescription: d\nuser-invocable: maybe\n---\n')).toContain('field-type');
  });
});

describe('lintSkill', () => {
  it('passes a clean portable skill', () => {
    expect(codes('---\nname: my-skill\ndescription: Does X. Use when Y.\n---\nBody')).toEqual([]);
  });

  it('flags a missing description', () => {
    expect(codes('---\nname: my-skill\n---\nBody')).toContain('description-missing');
  });

  it('suggests a fix for a misspelled field', () => {
    const parsed = parseSkill(
      '---\nname: my-skill\ndescription: d\nallowed_tools: Read\n---\n',
      'my-skill',
    );
    const unknown = lintSkill(parsed, 'my-skill').find((d) => d.code === 'field-unknown');
    expect(unknown?.message).toContain('allowed-tools');
  });

  it('notes Claude Code–only fields that claude.ai and the API reject', () => {
    expect(codes('---\nname: my-skill\ndescription: d\nargument-hint: "[n]"\n---\n')).toContain(
      'not-portable-fields',
    );
  });

  it('flags listing truncation over 1,536 characters', () => {
    const long = 'x'.repeat(1600);
    expect(codes(`---\nname: my-skill\ndescription: ${long}\n---\n`)).toEqual(
      expect.arrayContaining(['listing-truncated', 'description-not-portable']),
    );
  });

  it('notes name problems for portability', () => {
    expect(codes('---\nname: My Skill\ndescription: d\n---\n', 'my-skill')).toEqual(
      expect.arrayContaining(['name-not-portable', 'name-folder-mismatch']),
    );
    expect(codes('---\nname: claude-helper\ndescription: d\n---\n', 'claude-helper')).toContain(
      'name-reserved-word',
    );
  });

  it('warns about angle brackets in the description', () => {
    expect(codes('---\nname: my-skill\ndescription: Use <branch>\n---\n')).toContain(
      'description-angle-brackets',
    );
  });
});
