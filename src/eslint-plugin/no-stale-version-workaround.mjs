/**
 * no-stale-version-workaround — flag a workaround comment that names a Fuselage
 * package version the project has already reached.
 *
 * An upgrade passes the type and lint gates while a comment such as
 * "shortcut: icons up to 0.52 draw chevron-left pointing right; swap back with
 * icons 0.53" stays in place. The code under it then works against the new
 * version. This rule reads such comments and compares each named version with
 * the installed one.
 *
 * VALUE-FREE: the installed versions come from the consumer's packages at gate
 * time (run-gate.mjs). With no `installed` option the rule is a no-op.
 *
 * It reads JS comments and the CSS comments inside template strings (styled
 * components), where such notes often sit.
 *
 * A comment is a workaround when it says shortcut, workaround, hack, todo or
 * fixme. It is stale when the highest version it names for a package is at or
 * below the installed version of that package.
 *
 * Options (single schema object):
 *   installed  {Record<string, string>}
 *     Installed version by short name: fuselage, icons, fuselage-tokens,
 *     fuselage-hooks, fuselage-forms. Injected by run-gate.mjs.
 */

const MARKER_RE = /\b(shortcut|workaround|hack|todo|fixme)\b/i;
// A package name, at most 12 non-digit characters ("up to ", "v", "version "), then a version.
const VERSION_RE =
  /\b(fuselage(?:-(?:tokens|hooks|forms))?|icons|tokens)\b[^0-9\n]{0,12}?(\d+\.\d+(?:\.\d+)?)/gi;
const ALIASES = { tokens: 'fuselage-tokens' };

const parse = (version) =>
  String(version)
    .split(/[.-]/)
    .slice(0, 3)
    .map((part) => Number.parseInt(part, 10) || 0);

const compare = (a, b) => {
  const [x, y] = [parse(a), parse(b)];
  for (let i = 0; i < 3; i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  }
  return 0;
};

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Flag a workaround comment that names a Fuselage package version already installed.',
      recommended: true,
    },
    schema: [
      {
        type: 'object',
        properties: {
          installed: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      staleWorkaround:
        'This workaround names {{pkg}} {{named}}, and {{installed}} is installed. Do what the comment says for that version, or delete the workaround.',
    },
  },

  create(context) {
    const installed = context.options[0]?.installed;
    if (!installed || Object.keys(installed).length === 0) return {};

    const check = (text, loc) => {
      if (!MARKER_RE.test(text)) return;
      const highest = {};
      for (const [, name, version] of text.matchAll(VERSION_RE)) {
        const pkg = ALIASES[name.toLowerCase()] ?? name.toLowerCase();
        if (!highest[pkg] || compare(version, highest[pkg]) > 0) {
          highest[pkg] = version;
        }
      }
      for (const [pkg, named] of Object.entries(highest)) {
        const current = installed[pkg];
        if (!current || !/^\d/.test(current)) continue;
        if (compare(current, named) >= 0) {
          context.report({
            loc,
            messageId: 'staleWorkaround',
            data: { pkg, named, installed: current },
          });
        }
      }
    };

    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          check(comment.value, comment.loc);
        }
      },
      TemplateElement(node) {
        const { raw } = node.value;
        // The template text starts after the backtick or `}`, so line 0 begins one column in.
        const startColumn = node.loc.start.column + 1;
        for (const match of raw.matchAll(/\/\*[\s\S]*?\*\//g)) {
          const before = raw.slice(0, match.index).split('\n');
          const line = node.loc.start.line + before.length - 1;
          const column = before.length === 1 ? startColumn + before[0].length : before.at(-1).length;
          const lines = match[0].split('\n');
          const end = {
            line: line + lines.length - 1,
            column: lines.length === 1 ? column + match[0].length : lines.at(-1).length,
          };
          check(match[0], { start: { line, column }, end });
        }
      },
    };
  },
};
