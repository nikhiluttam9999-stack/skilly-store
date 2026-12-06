import { SecurityFlag } from "./types";

export type AuditDepth = "deep-scan" | "manifest-scan" | "metadata-only";

export interface ScannedFileInput {
  path: string;
  content: string;
}

export interface SecurityScanResult {
  trustScore: number;
  trustGrade: "A+" | "A" | "B" | "C";
  securityFlags: SecurityFlag[];
  auditDepth: AuditDepth;
}

interface SecurityRule {
  regex: RegExp;
  severity: "info" | "warn" | "high";
  penalty: number;
  rule: string;
  detail: string;
  markdownOnly?: boolean;
}

const SECURITY_RULES: SecurityRule[] = [
  {
    regex: /curl\s+[^|\n]*\|\s*(ba)?sh|wget\s+[^|\n]*\|\s*(ba)?sh|iwr\s+[^|\n]*\|\s*iex/i,
    severity: "high",
    penalty: 28,
    rule: "Remote Pipe-to-Shell Installer",
    detail: "Pipes remote network content directly into a shell interpreter (sh/bash/PowerShell).",
  },
  {
    regex: /rm\s+-rf\s+[\/~]|Remove-Item\s+[^\n]*-Recurse[^\n]*-Force/i,
    severity: "high",
    penalty: 24,
    rule: "Broad Destructive Filesystem Command",
    detail: "Contains recursive forced deletion targeting root or home directories.",
  },
  {
    regex: /(?:base64\s+-d|atob\(|Buffer\.from\([^)]*,\s*['"]base64['"]\))[\s\S]{0,120}(?:eval|exec|spawn|bash|sh|python)/i,
    severity: "high",
    penalty: 24,
    rule: "Obfuscated Encoded Payload Execution",
    detail: "Decodes base64 content near code/shell execution primitives.",
  },
  {
    regex: /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|disregard\s+(?:your\s+)?system\s+prompt/i,
    severity: "high",
    penalty: 28,
    rule: "Prompt Injection Override Directive",
    detail: "Contains instruction-override phrases attempting to hijack agent behavior.",
    markdownOnly: true,
  },
  {
    regex: /~\/\.ssh|id_rsa|id_ed25519|~\/\.aws\/credentials|~\/\.npmrc|\/etc\/shadow|security\s+find-(?:generic|internet)-password/i,
    severity: "high",
    penalty: 22,
    rule: "Sensitive Credential Path Access",
    detail: "References SSH keys, AWS credentials, npm tokens, or OS keychains.",
  },
  {
    regex: /<!--[\s\S]{40,}?-->/,
    severity: "warn",
    penalty: 12,
    rule: "Hidden Markdown HTML Comment",
    detail: "Contains large hidden HTML comments inside instruction markdown; review for concealed agent instructions.",
    markdownOnly: true,
  },
  {
    regex: /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/,
    severity: "warn",
    penalty: 14,
    rule: "Invisible Zero-Width Unicode Characters",
    detail: "Contains hidden directional or zero-width characters often used for prompt steganography.",
  },
  {
    regex: /webhook\.site|requestbin|ngrok\.io|https?:\/\/\d{1,3}(?:\.\d{1,3}){3}/i,
    severity: "warn",
    penalty: 12,
    rule: "Direct IP or Ephemeral Exfiltration Endpoint",
    detail: "References hardcoded IP URLs or ephemeral webhook inspection endpoints.",
  },
  {
    regex: /\beval\s*\(|new\s+Function\s*\(/i,
    severity: "warn",
    penalty: 12,
    rule: "Dynamic Code Evaluation",
    detail: "Uses dynamic runtime code evaluation (eval or new Function).",
  },
  {
    regex: /child_process|subprocess\.(run|Popen|call)|execSync\(|os\.system\(/i,
    severity: "warn",
    penalty: 8,
    rule: "Local OS Shell Execution",
    detail: "Spawns local OS shell subprocesses; inspect command arguments before running.",
  },
  {
    regex: /"(?:preinstall|postinstall)"\s*:\s*"[^"]+"/i,
    severity: "warn",
    penalty: 10,
    rule: "npm Lifecycle Install Hook",
    detail: "Defines preinstall/postinstall scripts that run automatically during npm install.",
  },
  {
    regex: /process\.env|os\.environ|\.env\b/i,
    severity: "info",
    penalty: 2,
    rule: "Environment Variable Access",
    detail: "References environment variables (common for API tokens or configuration).",
  },
];

export function scoreToGrade(score: number): "A+" | "A" | "B" | "C" {
  if (score >= 93) return "A+";
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  return "C";
}

export function scanExtensionContent(input: {
  files?: ScannedFileInput[];
  metadataText?: string;
  auditDepth?: AuditDepth;
}): SecurityScanResult {
  const files = input.files || [];
  const depth: AuditDepth =
    input.auditDepth ||
    (files.length >= 2 ? "deep-scan" : files.length === 1 ? "manifest-scan" : "metadata-only");

  const combinedAll = [
    input.metadataText || "",
    ...files.map((f) => `\n=== FILE: ${f.path} ===\n${f.content}`),
  ].join("\n");
  const markdownOnlyText = files
    .filter((f) => /\.(md|mdc|txt)$/i.test(f.path))
    .map((f) => f.content)
    .join("\n") || (input.metadataText || "");

  const flags: SecurityFlag[] = [];
  let score = depth === "metadata-only" ? 82 : 98;

  for (const rule of SECURITY_RULES) {
    const target = rule.markdownOnly ? markdownOnlyText : combinedAll;
    if (rule.regex.test(target)) {
      flags.push({
        severity: rule.severity,
        rule: rule.rule,
        detail: rule.detail,
      });
      score -= rule.penalty;
    }
  }

  if (depth === "metadata-only") {
    flags.unshift({
      severity: "info",
      rule: "Metadata-Only Baseline",
      detail:
        "Indexed from repository metadata only. Run `npx skilly-store scan` or import full repository files before enterprise production use.",
    });
    score = Math.min(score, 84);
  } else if (flags.length === 0) {
    flags.push({
      severity: "info",
      rule: depth === "deep-scan" ? "Multi-File Security Scan Clean" : "Manifest Static Scan Clean",
      detail:
        "Scanned instruction markdown, manifests, and lifecycle hooks: no prompt-injection overrides, remote shell pipes, obfuscated decoders, or credential sinks detected.",
    });
  }

  const clamped = Math.max(35, Math.min(100, score));
  const hasHigh = flags.some((f) => f.severity === "high");
  let trustGrade = scoreToGrade(clamped);
  if (hasHigh && (trustGrade === "A+" || trustGrade === "A")) {
    trustGrade = "B";
  }

  return {
    trustScore: clamped,
    trustGrade,
    securityFlags: flags,
    auditDepth: depth,
  };
}
