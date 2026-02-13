import React from 'react';
import { Badge, Group, ThemeIcon, Text } from '@mantine/core';

export default function StatusPill({ status }) {
  if (status === 'success') {
    return (
        <Badge variant="light" color="green" radius="xl" size="xs" tt="uppercase" fw={800}>
            Success
        </Badge>
    );
  }

  if (status === 'review') {
    return (
        <Badge variant="light" color="yellow" radius="xl" size="xs" tt="uppercase" fw={800}>
            Needs Review
        </Badge>
    );
  }

  if (status === 'transcribing') {
    return (
        <Badge variant="light" color="orange" radius="xl" size="xs" tt="uppercase" fw={800}>
            Transcribing
        </Badge>
    );
  }

  return null;
}