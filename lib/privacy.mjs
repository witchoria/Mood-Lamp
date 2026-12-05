// Spots things that shouldn't go into a public repo: home network addresses,
// emails, device ids and serials, hardware addresses, and secrets.
// Used by the pre-commit check (scripts/check-private.mjs).
//
// It can't recognize health numbers or names, so those still rely on habit:
// use made-up example values in docs, tests and comments.

const SAFE_ADDRESSES = new Set(["127.0.0.1", "0.0.0.0"]);

const hasMix = (s, digits, letters) =>
  (s.match(/\d/g)?.length ?? 0) >= digits && (s.match(/[a-z]/gi)?.length ?? 0) >= letters;

const RULES = [
  {
    kind: "network address",
    re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
    keep: (m) => !SAFE_ADDRESSES.has(m) && !m.startsWith("127."),
  },
  { kind: "email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { kind: "device or app id", re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi },
  { kind: "device serial", re: /\bMG[A-Z]?\d{6,}\b/g },
  { kind: "hardware address", re: /\b(?:[0-9a-f]{2}:){5}[0-9a-f]{2}\b/gi },
  { kind: "hardware address", re: /\b[0-9a-f]{6}fffe[0-9a-f]{6}\b/gi },
  {
    // Something named like a secret, given a value with letters and numbers in it.
    kind: "secret",
    re: /[\w-]*(?:secret|token|api[_-]?key|password|passwd)[\w-]*["']?\s*[:=]\s*["']?([A-Za-z0-9_\-./+]{12,})/gi,
    value: (m) => m[1],
    keep: (v) => hasMix(v, 2, 2),
  },
  {
    // A long random-looking string, like an access token: mixed case or pure hex,
    // and not readable words joined by dashes (like a file name).
    kind: "secret",
    re: /\b[A-Za-z0-9_-]{28,}\b/g,
    keep: (m) =>
      hasMix(m, 4, 4) &&
      m.split(/[-_]/).length <= 3 &&
      ((/[A-Z]/.test(m) && /[a-z]/.test(m)) || /^[0-9a-f]+$/i.test(m)),
  },
];

// Returns [{ kind, match }] for one line of text.
export function findPrivate(line, allow = []) {
  if (allow.some((a) => a && line.includes(a))) return [];
  const found = [];
  for (const rule of RULES) {
    for (const m of line.matchAll(rule.re)) {
      const match = rule.value ? rule.value(m) : m[0];
      if (rule.keep && !rule.keep(match)) continue;
      const overlaps = found.some((f) => f.match.includes(match) || match.includes(f.match));
      if (!overlaps) found.push({ kind: rule.kind, match });
    }
  }
  return found;
}

// Files that must never be committed, whatever they contain.
export function blockedPath(path) {
  const p = path.replace(/\\/g, "/");
  return /(^|\/)\.env$/.test(p) || /^tokens\//.test(p) || /^data\//.test(p) || /\.secret\.json$/.test(p);
}
