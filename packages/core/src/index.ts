export type {
  AgentAdapter,
  PathTemplate,
  Platform,
  PlatformPaths,
  ScopeDefinition,
  ScopeKind,
} from './types.ts';
export type { DirEntry, FsAdapter } from './fs-adapter.ts';
export { MemoryFsAdapter } from './memory-fs.ts';
export { splitFrontmatter, type FrontmatterSplit } from './frontmatter.ts';
export {
  baseName,
  joinPath,
  normalizeSeparators,
  parentDir,
  resolvePath,
  resolvePathTemplate,
  type PathContext,
} from './paths.ts';
export { countBySeverity, type Diagnostic, type Severity } from './diagnostics.ts';
export {
  BOOLEAN_FIELDS,
  CLAUDE_CODE_FIELDS,
  KNOWN_FIELDS,
  LIMITS,
  PORTABLE_FIELDS,
  parseLooseBoolean,
  suggestField,
} from './fields.ts';
export {
  collisionKey,
  containsApiReservedWord,
  invalidFolderNameReason,
  isPortableName,
  isReservedName,
} from './names.ts';
export { parseSkill, type ParsedSkill } from './parse-skill.ts';
export { lintSkill } from './lint.ts';
export {
  inspect,
  summarize,
  type InspectOptions,
  type Inspection,
  type InspectionSummary,
  type ScopeReport,
  type SkillContext,
  type SkillOverride,
  type SkillRecord,
  type SkillScopeRef,
  type SkillStatus,
} from './inspect.ts';
