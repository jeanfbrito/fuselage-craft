/**
 * no-deprecated-fuselage-prop — flag a prop that the installed Fuselage marks
 * `@deprecated` on a component imported from `@rocket.chat/fuselage*`
 * (e.g. the boolean `<Button primary>` on Fuselage 1.0, replaced by `variant="primary"`).
 *
 * Deprecated props still typecheck, so the type gate never reports them.
 *
 * VALUE-FREE: no stored prop list. The deprecated set is read live from the
 * installed types by resolveDeprecatedProps() and injected by run-gate.mjs.
 *
 * CRITICAL: If the `deprecatedProps` option is absent or empty this rule is a
 * complete NO-OP. It must NEVER flag anything without live data.
 *
 * Options (single schema object):
 *   deprecatedProps  {Array<{component, prop, replacement: string|null, note?: string}>}
 */

const FUSELAGE_RE = /^@rocket\.chat\/fuselage/;

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Flag props the installed Fuselage marks @deprecated on its components.',
      recommended: true,
    },
    schema: [
      {
        type: 'object',
        properties: {
          deprecatedProps: {
            type: 'array',
            description:
              'Deprecated prop list from resolveDeprecatedProps(). Injected by run-gate.mjs. ' +
              'When absent the rule is a no-op.',
            items: {
              type: 'object',
              properties: {
                component: { type: 'string' },
                prop: { type: 'string' },
                replacement: { type: ['string', 'null'] },
                note: { type: 'string' },
              },
              required: ['component', 'prop'],
              additionalProperties: true,
            },
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      deprecatedProp:
        '`{{prop}}` is deprecated on Fuselage `{{component}}`. Use `{{replacement}}` instead.',
      deprecatedPropNote:
        '`{{prop}}` is deprecated on Fuselage `{{component}}`: {{note}}',
    },
  },

  create(context) {
    const list = context.options[0]?.deprecatedProps;
    if (!Array.isArray(list) || list.length === 0) return {}; // NO-OP guard

    // component name → Map(prop → entry)
    const byComponent = new Map();
    for (const entry of list) {
      if (typeof entry.component !== 'string' || typeof entry.prop !== 'string') continue;
      if (!byComponent.has(entry.component)) byComponent.set(entry.component, new Map());
      byComponent.get(entry.component).set(entry.prop, entry);
    }

    // local JSX name → imported Fuselage component name (handles `import { Button as B }`)
    const localToComponent = new Map();
    // local namespace names (`import * as F from '@rocket.chat/fuselage'` → `<F.Button>`)
    const namespaces = new Set();

    return {
      ImportDeclaration(node) {
        if (typeof node.source.value !== 'string' || !FUSELAGE_RE.test(node.source.value)) return;
        for (const spec of node.specifiers) {
          if (spec.type === 'ImportNamespaceSpecifier') namespaces.add(spec.local.name);
          if (spec.type !== 'ImportSpecifier') continue;
          const imported = spec.imported.type === 'Identifier' ? spec.imported.name : spec.imported.value;
          if (byComponent.has(imported)) localToComponent.set(spec.local.name, imported);
        }
      },
      JSXOpeningElement(node) {
        let component;
        if (node.name.type === 'JSXIdentifier') {
          component = localToComponent.get(node.name.name);
        } else if (
          node.name.type === 'JSXMemberExpression' &&
          node.name.object.type === 'JSXIdentifier' &&
          namespaces.has(node.name.object.name)
        ) {
          component = node.name.property.name;
        }
        if (!component || !byComponent.has(component)) return;
        const props = byComponent.get(component);
        for (const attr of node.attributes) {
          if (attr.type !== 'JSXAttribute' || attr.name.type !== 'JSXIdentifier') continue;
          const entry = props.get(attr.name.name);
          if (!entry) continue;
          if (entry.replacement) {
            context.report({
              node: attr,
              messageId: 'deprecatedProp',
              data: { prop: entry.prop, component, replacement: entry.replacement },
            });
          } else {
            context.report({
              node: attr,
              messageId: 'deprecatedPropNote',
              data: { prop: entry.prop, component, note: entry.note || 'check the Fuselage docs' },
            });
          }
        }
      },
    };
  },
};
