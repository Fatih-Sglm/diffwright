export const MAX_DIFF_CHARS = 200_000;

export interface PromptInput { format: string; workItemRef?: string; rules: Record<string, string>; extra: string; draft: string; maxLength?: number; files: string[]; diff: string }

export function extractWorkItem(branch: string | undefined, pattern: string): string | undefined {
  if (!branch) { return undefined; }
  try {
    const m = new RegExp(pattern).exec(branch);
    return m ? (m[1] ?? m[0]) : undefined;
  } catch {
    return undefined;
  }
}

export function formatWorkItem(id: string, template: string): string {
  return template.split('{id}').join(id);
}

export function buildPrompt(input: PromptInput): string {
  const parts = ['Write a git commit message for the changes below. Output ONLY the commit message: no explanation, no code fences.'];
  parts.push(`Format:\n${input.format}`);
  if (input.workItemRef) { parts.push(`Work item:\nInclude this work item reference as the format describes: ${input.workItemRef}`); }
  const rules = Object.entries(input.rules);
  if (rules.length) {
    // ponytail: glob matching is delegated to the model; add a real matcher only if it proves unreliable
    parts.push(`Rules:\nApply a rule only if one of the changed files matches its glob.\n${rules.map(([g, i]) => `- ${g}: ${i}`).join('\n')}`);
  }
  if (input.extra) { parts.push(`Additional instructions:\n${input.extra}`); }
  if (input.draft) { parts.push(`Draft from the user:\nThe user started writing this message; use it as a hint for intent and wording:\n${input.draft}`); }
  if (input.maxLength) { parts.push(`Max length:\nThe whole message must be at most ${input.maxLength} characters.`); }
  parts.push(`Changed files:\n${input.files.join('\n')}`);
  const diff = input.diff.length > MAX_DIFF_CHARS ? `${input.diff.slice(0, MAX_DIFF_CHARS)}\n[diff truncated]` : input.diff;
  parts.push(`Diff:\n${diff}`);
  return parts.join('\n\n');
}

export function cleanOutput(raw: string, maxLength?: number): string {
  let s = raw.trim();
  const m = /^```[^\n]*\n([\s\S]*?)\n?```$/.exec(s);
  if (m) { s = m[1].trim(); }
  if (!maxLength || maxLength <= 0 || s.length <= maxLength) { return s; }
  const cut = s.slice(0, maxLength + 1).search(/\s\S*$/);
  return s.slice(0, cut > 0 ? cut : maxLength).trimEnd();
}
