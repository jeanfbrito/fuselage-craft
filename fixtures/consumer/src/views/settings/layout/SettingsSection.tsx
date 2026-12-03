/** A named container: built from Stack, never counted (layout/ folder). */
import React, { type ReactNode } from 'react';
import { Stack, Text } from '@rocket.chat/fuselage';

export default function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack is='section' gap='x16'>
      <Text>{title}</Text>
      {children}
    </Stack>
  );
}
