/**
 * no-raw-layout — in a screen file, flag each raw layout element: a DOM
 * `div` / `span` / `section`, or a Fuselage layout primitive (`Box`, `Stack`)
 * imported from `@rocket.chat/fuselage`. A screen composes named containers;
 * a raw layout element in it means a container is missing.
 *
 * Severity: WARN. It is a layout-debt count for the audit trend, not a
 * conformance failure. Which files are screens is decided in eslint.config.mjs
 * (`views/`, `screens/`, `pages/`, never `layout/`).
 *
 * VALUE-FREE: no token or value. The primitive names are an option, defaulting
 * to the two layout primitives, as require-field-wrapper defaults to `Field`.
 *
 * Options (single schema object):
 *   primitives {string[]}  Fuselage component names that count (default: ['Box', 'Stack']).
 */

const DOM_TAGS = new Set(['div', 'span', 'section']);
const DEFAULT_PRIMITIVES = ['Box', 'Stack'];
const FUSELAGE_MAIN = '@rocket.chat/fuselage';

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Flag raw layout elements in screens; compose a named container instead.',
      recommended: false,
    },
    schema: [
      {
        type: 'object',
        properties: { primitives: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
    messages: {
      rawLayout:
        'Raw layout element <{{name}}> in a screen. Compose a container named for its role (for example in a layout/ folder next to the screen) and use it here.',
    },
  },

  create(context) {
    const primitives = new Set(context.options[0]?.primitives ?? DEFAULT_PRIMITIVES);
    const localPrimitives = new Set(); // `Box`, or an alias such as `FBox`
    const namespaces = new Set(); // `F` from `import * as F from '@rocket.chat/fuselage'`

    return {
      // Read every import first: an import below its first use is legal (hoisted).
      Program(program) {
        for (const node of program.body) {
          if (node.type !== 'ImportDeclaration' || node.source.value !== FUSELAGE_MAIN) continue;
          for (const spec of node.specifiers) {
            if (spec.type === 'ImportNamespaceSpecifier') namespaces.add(spec.local.name);
            else if (spec.type === 'ImportSpecifier' && primitives.has(spec.imported.name)) {
              localPrimitives.add(spec.local.name);
            }
          }
        }
      },
      JSXOpeningElement(node) {
        const { name } = node;
        let shown = null;
        if (name.type === 'JSXIdentifier') {
          if (DOM_TAGS.has(name.name) || localPrimitives.has(name.name)) shown = name.name;
        } else if (
          name.type === 'JSXMemberExpression' &&
          name.object.type === 'JSXIdentifier' &&
          namespaces.has(name.object.name) &&
          primitives.has(name.property.name)
        ) {
          shown = `${name.object.name}.${name.property.name}`;
        }
        if (shown) context.report({ node, messageId: 'rawLayout', data: { name: shown } });
      },
    };
  },
};
