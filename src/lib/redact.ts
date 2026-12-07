/**
 * Redaction of sensitive values before messages are sent to the model.
 * Pure functions — safe to run on both server and client (client uses it only
 * to preview which messages were scrubbed; the server redacts for real).
 */

export interface RedactResult {
  text: string;
  count: number;
}

interface Rule {
  re: RegExp;
  replacement: string;
}

// Order matters: specific token shapes first, then generic key=value secrets.
const RULES: Rule[] = [
  // Emails
  {
    re: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    replacement: "[REDACTED-EMAIL]",
  },
  // AWS access key IDs
  { re: /\b(?:AKIA|ASIA|ABIA|ACCA)[A-Z0-9]{16}\b/g, replacement: "[REDACTED-AWS-KEY]" },
  // Slack tokens
  { re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, replacement: "[REDACTED-SLACK-TOKEN]" },
  // GitHub tokens
  { re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, replacement: "[REDACTED-GITHUB-TOKEN]" },
  // Anthropic / OpenAI style secret keys
  { re: /\bsk-ant-[A-Za-z0-9_-]{10,}\b/g, replacement: "[REDACTED-ANTHROPIC-KEY]" },
  { re: /\bsk-[A-Za-z0-9_-]{16,}\b/g, replacement: "[REDACTED-API-KEY]" },
  // JWTs
  {
    re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
    replacement: "[REDACTED-JWT]",
  },
  // Bearer tokens
  { re: /\bBearer\s+[A-Za-z0-9._~+/=-]{16,}/gi, replacement: "Bearer [REDACTED-TOKEN]" },
  // Credentials embedded in URLs: postgres://user:pass@host
  {
    re: /\b([a-z][a-z0-9+.-]*:\/\/)([^/\s:@]+):([^/\s@]+)@/gi,
    replacement: "$1$2:[REDACTED]@",
  },
  // key=value / key: value secrets (prefix like DD_ or AWS_ allowed)
  {
    re: /\b([\w.-]*(?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key))\s*[=:]\s*([^\s"';,}]{4,})/gi,
    replacement: "$1=[REDACTED]",
  },
];

/** Redact emails, keys, tokens and URL credentials. Returns scrubbed text + count. */
export function redact(text: string): RedactResult {
  let out = text;
  let count = 0;
  for (const { re, replacement } of RULES) {
    re.lastIndex = 0;
    out = out.replace(re, () => {
      count += 1;
      return replacement;
    });
  }
  return { text: out, count };
}
