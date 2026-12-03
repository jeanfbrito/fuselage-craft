/**
 * Screen fixture for no-raw-layout: 3 raw layout elements (Box, Stack, div).
 * The gate warns once per element; the container in layout/ is not counted.
 */
import React from 'react';
import { Box, Stack, Text } from '@rocket.chat/fuselage';
import SettingsSection from './layout/SettingsSection';

export function SettingsScreen() {
  return (
    <Box>
      <Stack gap='x8'>
        <div>raw</div>
        <Text>counted? no</Text>
      </Stack>
      <SettingsSection title='General'>
        <Text>inside a named container</Text>
      </SettingsSection>
    </Box>
  );
}
