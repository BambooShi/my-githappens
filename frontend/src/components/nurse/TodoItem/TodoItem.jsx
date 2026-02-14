import React from 'react';
import { Group, Box, Text, Checkbox } from '@mantine/core';
import styles from './TodoItem.module.css';

export default function TodoItem({ id, label, note, done, onToggle }) {
  return (
    <Group
        align="flex-start"
        wrap="nowrap"
        p="sm"
        className={styles.item}
    >
        <Checkbox checked={done} onChange={() => onToggle(id)} radius="sm" color="blue" mt={2} />
        <Box>
            <Text fw={600} td={done ? 'line-through' : 'none'}>
                {label}
            </Text>
            <Text size="xs" c="dimmed">
                {note}
            </Text>
        </Box>
    </Group>
  );
}