/**
 * ESLint plugin — fuselage-craft-gate
 *
 * Exposes the gate rules as a standard ESLint plugin object.
 * Import this in eslint.config.mjs via the local path.
 */

import noRawColor from './no-raw-color.mjs';
import noLiteralDimension from './no-literal-dimension.mjs';
import noLiteralShadow from './no-literal-shadow.mjs';
import noLiteralMediaQuery from './no-literal-media-query.mjs';
import requireFieldWrapper from './require-field-wrapper.mjs';
import preferBox from './prefer-box.mjs';
import preferButton from './prefer-button.mjs';
import validColorToken from './valid-color-token.mjs';
import noDeprecatedFuselageExport from './no-deprecated-fuselage-export.mjs';
import noDeprecatedFuselageProp from './no-deprecated-fuselage-prop.mjs';
import noRawLayout from './no-raw-layout.mjs';
import noStaleVersionWorkaround from './no-stale-version-workaround.mjs';

export default {
  meta: {
    name: 'fuselage-craft-gate',
  },
  rules: {
    'no-raw-color': noRawColor,
    'no-literal-dimension': noLiteralDimension,
    'no-literal-shadow': noLiteralShadow,
    'no-literal-media-query': noLiteralMediaQuery,
    'require-field-wrapper': requireFieldWrapper,
    'prefer-box': preferBox,
    'prefer-button': preferButton,
    'valid-color-token': validColorToken,
    'no-deprecated-fuselage-export': noDeprecatedFuselageExport,
    'no-deprecated-fuselage-prop': noDeprecatedFuselageProp,
    'no-raw-layout': noRawLayout,
    'no-stale-version-workaround': noStaleVersionWorkaround,
  },
};
