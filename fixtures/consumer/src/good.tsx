/**
 * good.tsx — fixture that should pass the fuselage-craft gate.
 *
 * Uses Box with semantic token props, Field wrapper around inputs,
 * and Fuselage components (Button). No raw hex, no literal px, no literal shadows.
 */

import React from 'react';
import {
  Box,
  Button,
  ButtonGroup,
  Field,
  FieldLabel,
  FieldRow,
  Modal,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  Stack,
} from '@rocket.chat/fuselage';
import { TextInput } from '@rocket.chat/fuselage-forms';

export function GoodComponent() {
  return (
    <Box color='default' padding='x16'>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldRow>
          <TextInput placeholder='Enter your name' />
        </FieldRow>
      </Field>
      <Button variant='primary'>Submit</Button>
    </Box>
  );
}

// Fuselage 2.0: Modal renders its own form (onSubmit + a type='submit' button),
// and Stack takes a closed `is`.
export function GoodModalForm({ onSave }: { onSave: () => void }) {
  return (
    <Modal onSubmit={onSave}>
      <ModalHeader>
        <ModalTitle>Rename</ModalTitle>
      </ModalHeader>
      <ModalContent>
        <Stack is='ul' direction='column' gap='x8'>
          <li>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <FieldRow>
                <TextInput />
              </FieldRow>
            </Field>
          </li>
        </Stack>
      </ModalContent>
      <ModalFooter>
        <ButtonGroup align='end'>
          <Button variant='primary' type='submit'>
            Save
          </Button>
        </ButtonGroup>
      </ModalFooter>
    </Modal>
  );
}
