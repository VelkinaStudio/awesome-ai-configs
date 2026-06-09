// Regenerates README.md from the live RuleSell catalog.
// Usage: node generate.mjs   (Node 18+, no deps)
const BASE = "https://www.rulesell.com/api/rulesets";
const CATS = { RULES: "Cursor & editor rules", SKILL: "Claude Code skills", AGENT: "Agents", MCP_SERVER: "MCP servers", PROMPT: "Prompts", WORKFLOW: "Workflows", CLI: "CLIs", HOOK: "Hooks", PLUGIN: "Plugins", BUNDLE: "Bundles", OTHER: "Other" };

const grade = (q) => (q >= 80 ? "A" : q >= 60 ? "B" : "C");
const cut = (s, n) => {
  s = (s || "").replace(/\|/g, "\|").replace(/\n/g, " ").trim();
  if (s.length <= n) return s;
  const t = s.slice(0, n);
  return t.slice(0, t.lastIndexOf(" ") > 40 ? t.lastIndexOf(" ") : n) + "…";
};

let cursor = null, all = [], guard = 0;
do {
  const u = BASE + "?pageSize=50&sort=most_voted" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : "");
  const j = await (await fetch(u)).json();
  all.push(...(j.data || []));
  cursor = j.pagination?.nextCursor ?? null;
} while (cursor && ++guard < 20);
const seen = new Set();
all = all.filter((x) => x.status !== "DRAFT" && !seen.has(x.slug) && seen.add(x.slug));

const byCat = {};
for (const a of all) (byCat[a.category] ??= []).push(a);
const order = Object.keys(CATS).filter((c) => byCat[c]?.length);
const today = new Date().toISOString().slice(0, 10);

let md = "# Awesome AI Configs — quality-scored\n\n";
md += "> " + all.length + " AI coding configs — Cursor rules, Claude Code skills, MCP servers, agents — each with a measured quality grade instead of a star count.\n\n";
md += "Every entry carries an **A/B/C grade** computed from three shipped signals: source freshness (days since last push), schema cleanliness (valid metadata, license, preview), and review score. GitHub stars are **not** an input — across this catalog, log-stars correlate with quality score at roughly **r = 0.04**. Stars measure popularity; these grades measure whether a config is current, well-formed, and reviewed.\n\n";
md += "Generated from the live catalog at [rulesell.com](https://www.rulesell.com/?utm_source=github&utm_medium=awesome-list) on " + today + " (`node generate.mjs` regenerates it). Install any entry with the open-source CLI: [`npm i -g rulesell`](https://github.com/VelkinaStudio/rulesell-cli) → `rulesell install <slug>`.\n\n## Contents\n\n";
for (const c of order) md += "- [" + CATS[c] + "](#" + CATS[c].toLowerCase().replace(/[&]/g, "").replace(/\s+/g, "-").replace(/--+/g, "-") + ") (" + byCat[c].length + ")\n";
md += "\n";
for (const c of order) {
  md += "## " + CATS[c] + "\n\n| Grade | Config | Author | Stars | What it is |\n|---|---|---|---|---|\n";
  for (const a of byCat[c].sort((x, y) => (y.qualityScore ?? 0) - (x.qualityScore ?? 0)).slice(0, 40)) {
    const author = a.sourceAuthorLogin ? "[@" + a.sourceAuthorLogin + "](https://github.com/" + a.sourceAuthorLogin + ")" : a.author?.username ? "@" + a.author.username : "—";
    md += "| **" + grade(a.qualityScore ?? 0) + "** " + (a.qualityScore ?? "") + " | [" + cut(a.title, 60) + "](https://www.rulesell.com/r/" + a.slug + "?utm_source=github&utm_medium=awesome-list) | " + author + " | " + (a.sourceStars ?? "—") + " | " + cut(a.description, 110) + " |\n";
  }
  md += "\n";
}
md += "## How grading works\n\n- **Freshness (30%)** — days since the source repo's last push; stale repos lose points.\n- **Schema cleanliness (35%)** — valid category, SPDX license, description, preview length.\n- **Review score (35%)** — verified reviews when they exist; neutral 60 below 3 ratings.\n\nNot shipped yet (roadmap, tracked honestly at [rulesell.com/trust](https://www.rulesell.com/trust)): automated security scanning, install-success telemetry.\n\n## Contributing\n\nThis list is generated from the RuleSell catalog. To add a config: publish it at [rulesell.com/sell](https://www.rulesell.com/sell) (free) — it appears here at the next regeneration. Corrections: open an issue.\n\n## License\n\nCC0 — the list itself. Each linked config keeps its own license (shown on its listing page).\n";

const fs = await import("fs");
fs.writeFileSync("README.md", md);
console.log("README regenerated:", all.length, "assets,", md.length, "bytes");
