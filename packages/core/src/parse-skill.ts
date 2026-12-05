import { parse as parseYaml } from 'yaml';
import type { Diagnostic } from './diagnostics.ts';
import { BOOLEAN_FIELDS, parseLooseBoolean } from './fields.ts';
import { splitFrontmatter } from './frontmatter.ts';

export interface ParsedSkill {
  /** Effective name: frontmatter `name`, or the folder name. */
  name: string;
  nameSource: 'frontmatter' | 'folder';
  /** Effective description: frontmatter, or the first non-empty body line. */
  description: string | null;
  descriptionSource: 'frontmatter' | 'body' | 'none';
  whenToUse: string | null;
  disableModelInvocation: boolean;
  userInvocable: boolean;
  /** Parsed frontmatter fields; empty when missing or unparseable. */
  fields: Record<string, unknown>;
  hasFrontmatter: boolean;
  body: string;
  bodyLines: number;
  /** Problems found while parsing (YAML errors, bad field types). */
  diagnostics: Diagnostic[];
}

/**
 * Parse a SKILL.md file the way Claude Code reads it: frontmatter only counts
 * if `---` is the first line, and broken YAML still loads the skill with no
 * fields set.
 */
export function parseSkill(text: string, folderName: string): ParsedSkill {
  const diagnostics: Diagnostic[] = [];
  const split = splitFrontmatter(text);
  let fields: Record<string, unknown> = {};

  if (split.error === 'unterminated-frontmatter') {
    diagnostics.push({
      code: 'frontmatter-unterminated',
      severity: 'error',
      message:
        'Frontmatter starts with --- but has no closing ---. The whole file is treated as content.',
    });
  } else if (split.frontmatter === null) {
    diagnostics.push({
      code: 'frontmatter-missing',
      severity: 'warning',
      message: 'No frontmatter. Add a --- block with at least a description.',
    });
  } else if (split.frontmatter.trim() !== '') {
    try {
      const value: unknown = parseYaml(split.frontmatter);
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        fields = value as Record<string, unknown>;
      } else {
        diagnostics.push({
          code: 'frontmatter-not-mapping',
          severity: 'error',
          message:
            'Frontmatter must be key: value pairs. Claude Code loads this skill with no fields.',
        });
      }
    } catch (error) {
      const detail = (error as Error).message.split('\n')[0];
      diagnostics.push({
        code: 'yaml-invalid',
        severity: 'error',
        message: `Frontmatter YAML does not parse (${detail}). Claude Code loads this skill with no fields, so Claude cannot match on its description.`,
      });
    }
  }

  const rawName = fields['name'];
  let name = folderName;
  let nameSource: ParsedSkill['nameSource'] = 'folder';
  if (typeof rawName === 'string' && rawName.trim() !== '') {
    name = rawName.trim();
    nameSource = 'frontmatter';
  } else if (rawName !== undefined && rawName !== null) {
    diagnostics.push({
      code: 'field-type',
      severity: 'warning',
      field: 'name',
      message: '`name` must be a string. The folder name is used instead.',
    });
  }

  const body = split.body;
  const rawDescription = fields['description'];
  let description: string | null = null;
  let descriptionSource: ParsedSkill['descriptionSource'] = 'none';
  if (typeof rawDescription === 'string' && rawDescription.trim() !== '') {
    description = rawDescription.trim();
    descriptionSource = 'frontmatter';
  } else {
    if (
      rawDescription !== undefined &&
      rawDescription !== null &&
      typeof rawDescription !== 'string'
    ) {
      diagnostics.push({
        code: 'field-type',
        severity: 'warning',
        field: 'description',
        message: '`description` must be a string.',
      });
    }
    const firstLine = body.split('\n').find((l) => l.trim() !== '');
    if (firstLine !== undefined) {
      description = firstLine.trim();
      descriptionSource = 'body';
    }
  }

  const rawWhen = fields['when_to_use'];
  const whenToUse = typeof rawWhen === 'string' && rawWhen.trim() !== '' ? rawWhen.trim() : null;

  const booleans: Record<string, boolean> = {};
  for (const field of BOOLEAN_FIELDS) {
    if (!(field in fields)) continue;
    const parsed = parseLooseBoolean(fields[field]);
    if (parsed === undefined) {
      diagnostics.push({
        code: 'field-type',
        severity: 'warning',
        field,
        message: `\`${field}\` must be true/false (also yes/no, on/off, 1/0).`,
      });
    } else {
      booleans[field] = parsed;
    }
  }

  return {
    name,
    nameSource,
    description,
    descriptionSource,
    whenToUse,
    disableModelInvocation: booleans['disable-model-invocation'] ?? false,
    userInvocable: booleans['user-invocable'] ?? true,
    fields,
    hasFrontmatter: split.frontmatter !== null,
    body,
    bodyLines: body === '' ? 0 : body.replace(/\n$/, '').split('\n').length,
    diagnostics,
  };
}
