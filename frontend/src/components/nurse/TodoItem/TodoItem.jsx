import React from 'react';
import { Group, Box, Text, Checkbox, ActionIcon } from '@mantine/core';
import { IconTrash } from '@tabler/icons-react';
import styles from './TodoItem.module.css';

export default function TodoItem({ id, label, note, patientName, patientRoom, done, onToggle, onDelete }) {
  return (
    <Group
        align="flex-start"
        wrap="nowrap"
        p="sm"
        className={styles.item}
    >
        <Checkbox checked={done} onChange={() => onToggle(id)} radius="sm" color="blue" mt={2} />
        <Box style={{ flex: 1 }}>
            <Text fw={600} td={done ? 'line-through' : 'none'}>
                {label}
            </Text>
            {patientRoom && (
                <Text size="xs" c="blue" fw={500}>
                    Room {patientRoom} {patientName && `– ${patientName}`}
                </Text>
            )}
            <Text size="xs" c="dimmed">
                {note}
            </Text>
        </Box>
        {onDelete && (
          <ActionIcon 
            variant="subtle" 
            color="gray" 
            size="sm"
            onClick={() => onDelete(id)}
            aria-label="Delete task"
          >
            <IconTrash size={16} />
          </ActionIcon>
        )}
    </Group>
  );
}