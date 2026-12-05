import type { Diagnostic } from './diagnostics.ts';
import { KNOWN_FIELDS, LIMITS, PORTABLE_FIELD_SET, suggestField } from './fields.ts';
import { containsApiReservedWord, isPortableName } from './names.ts';
import type { ParsedSkill } from './parse-skill.ts';

/**
 * Lint rules on top of parsing. They cover:
 * - Claude Code behaviour (missing description, truncation, typos in field names)
 * - portability to claude.ai, the Claude API and the agentskills.io standard
 */
export function lintSkill(skill: ParsedSkill, folderName: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  const { fields } = skill;

  // --- Claude Code behaviour -------------------------------------------------
  if (skill.descriptionSource !== 'frontmatter') {
    out.push({
      code: 'description-missing',
      severity: 'warning',
      field: 'description',
      message:
        skill.descriptionSource === 'body'
          ? 'No `description`. Claude Code falls back to the first line of the body, which rarely says when to use the skill.'
          : 'No `description`. Claude has nothing to decide when to use this skill.',
    });
  }

  const listingLength =
    (skill.description ?? '').length + (skill.whenToUse ? skill.whenToUse.length + 1 : 0);
  if (listingLength > LIMITS.listingChars) {
    out.push({
      code: 'listing-truncated',
      severity: 'warning',
      field: 'description',
      message: `description + when_to_use is ${listingLength} characters. Claude Code cuts it at ${LIMITS.listingChars} in the skill listing.`,
    });
  }

  for (const key of Object.keys(fields)) {
    if (KNOWN_FIELDS.has(key)) continue;
    const suggestion = suggestField(key);
    out.push({
      code: 'field-unknown',
      severity: 'warning',
      field: key,
      message: suggestion
        ? `Unknown field \`${key}\`. Did you mean \`${suggestion}\`? Claude Code ignores unknown fields silently.`
        : `Unknown field \`${key}\`. Claude Code ignores it silently, and claude.ai / the API reject it.`,
    });
  }

  if (/[<>]/.test(skill.description ?? '') || /[<>]/.test(skill.whenToUse ?? '')) {
    out.push({
      code: 'description-angle-brackets',
      severity: 'warning',
      field: 'description',
      message:
        '< and > are shown as &lt; / &gt; to Claude, and the API rejects XML tags. Use [placeholder] instead.',
    });
  }

  if (skill.bodyLines > LIMITS.recommendedBodyLines) {
    out.push({
      code: 'body-too-long',
      severity: 'info',
      message: `SKILL.md body is ${skill.bodyLines} lines. Keep it under ${LIMITS.recommendedBodyLines} and move details into reference files.`,
    });
  }

  const compatibility = fields['compatibility'];
  if (typeof compatibility === 'string' && compatibility.length > LIMITS.compatibilityChars) {
    out.push({
      code: 'compatibility-too-long',
      severity: 'warning',
      field: 'compatibility',
      message: `\`compatibility\` is ${compatibility.length} characters (max ${LIMITS.compatibilityChars}).`,
    });
  }

  // --- Portability (claude.ai, Claude API, agentskills.io) -------------------
  const claudeOnly = Object.keys(fields).filter(
    (k) => KNOWN_FIELDS.has(k) && !PORTABLE_FIELD_SET.has(k),
  );
  if (claudeOnly.length > 0) {
    out.push({
      code: 'not-portable-fields',
      severity: 'info',
      message: `Claude Code–only fields: ${claudeOnly.join(', ')}. Uploading to claude.ai or the Claude API will fail.`,
    });
  }

  if (skill.nameSource === 'folder') {
    out.push({
      code: 'name-missing',
      severity: 'info',
      field: 'name',
      message:
        'No `name`; Claude Code uses the folder name. The open standard and the API require `name`.',
    });
  } else {
    if (!isPortableName(skill.name)) {
      out.push({
        code: 'name-not-portable',
        severity: 'info',
        field: 'name',
        message: `\`${skill.name}\` is not portable: use 1–64 lowercase letters, digits and single hyphens.`,
      });
    }
    if (skill.name !== folderName) {
      out.push({
        code: 'name-folder-mismatch',
        severity: 'info',
        field: 'name',
        message: `\`name\` (${skill.name}) differs from the folder name (${folderName}). The open standard requires them to match.`,
      });
    }
  }

  if (containsApiReservedWord(skill.name)) {
    out.push({
      code: 'name-reserved-word',
      severity: 'info',
      field: 'name',
      message: 'The Claude API rejects names containing "anthropic" or "claude".',
    });
  }

  if (
    (skill.description ?? '').length > LIMITS.portableDescriptionChars &&
    skill.descriptionSource === 'frontmatter'
  ) {
    out.push({
      code: 'description-not-portable',
      severity: 'info',
      field: 'description',
      message: `description is over ${LIMITS.portableDescriptionChars} characters, the limit for claude.ai, the API and the open standard.`,
    });
  }

  return out;
}
