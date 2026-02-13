// src/pages/nurse/Dashboard/index.jsx
import React, { useState } from 'react';
import {
  Grid, Paper,
  Title,
  Text,
  Group,
  Button,
  Stack,
  Table,
  Divider,
  Box,
  ThemeIcon,
  SimpleGrid,
  Checkbox,
} from '@mantine/core';
import {
  IconCloudUpload,
  IconCamera,
  IconHourglassEmpty,
  IconEye,
  IconStethoscope,
  IconChartBar,
  IconUserPlus,
} from '@tabler/icons-react';

// Reused components on this page
import StatusPill from '../../../components/nurse/StatusPill.jsx';
import TodoItem from '../../../components/nurse/TodoItem/TodoItem.jsx';
import styles from './Dashboard.module.css';

export default function NurseDashboard() {
    
  // ===== Data (demo, replace with API data later) =====================================

  const recentRows = [
    {
      initials: 'JM',
      color: 'blue',
      name: 'James Miller',
      type: 'Handwritten Intake',
      time: '10:24 AM',
      status: 'success', // success | review | transcribing
      disabledAction: false,
    },
    {
      initials: 'SA',
      color: 'violet',
      name: 'Sarah Alvardo',
      type: 'Voice Note',
      time: '10:15 AM',
      status: 'transcribing',
      disabledAction: true,
    },
    {
      initials: 'RH',
      color: 'red',
      name: 'Robert Hughes',
      type: 'Consent Form',
      time: '09:42 AM',
      status: 'review',
      disabledAction: false,
    },
  ];

  const [todos, setTodos] = useState([
    { id: 1, label: 'Administer medication to Room 302', note: 'Due by 11:30 AM • Urgent', done: false },
    { id: 2, label: 'Check vitals for Patient #210', note: 'Routine hourly check', done: false },
    { id: 3, label: 'Update intake form for Sarah A.', note: 'Syncing from Voice Note', done: false },
  ]);

  const remainingTodos = todos.filter((t) => !t.done).length;
  const toggleTodo = (id) =>
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  // ===== Page Sections =======================================================

  function DigitizationUploadSection() {
    return (
      <Paper p="md" withBorder radius="md">
        <Title order={3}>Digitization Hub</Title>

        <Box
          mt="sm"
          p="xl"
          className={styles.digitizationDropzone}
        >
          <Stack align="center" gap="sm">
            <ThemeIcon color="blue" variant="light" size="xl" radius="xl">
              <IconCloudUpload size={24} />
            </ThemeIcon>

            <Stack gap={2} align="center">
              <Text fw={700}>Upload & Scan Handwritten Forms</Text>
              <Text c="dimmed" size="sm" ta="center" maw={420}>
                Drag and drop scanned PDF, JPG, or PNG documents here for AI OCR
                processing.
              </Text>
            </Stack>

            <Group gap="sm" mt="xs">
              <Button color="blue">Browse Files</Button>
              <Button variant="default" leftSection={<IconCamera size={16} />}>
                Use Camera
              </Button>
            </Group>
          </Stack>
        </Box>
      </Paper>
    );
  }

  function RecentIntakeTable() {
    return (
      <Paper withBorder radius="md">
        <Group justify="space-between" px="md" py="sm">
          <Title order={3}>Recent Intake Records</Title>
          <Button variant="subtle" color="blue" size="xs">
            View All
          </Button>
        </Group>
        <Divider />

        <Table.ScrollContainer minWidth={500}>
          <Table verticalSpacing="sm" striped>
            <Table.Thead>
              <Table.Tr className={styles.tableHeaderRow}>
                <Table.Th className={styles.centerCol}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Patient Name
                  </Text>
                </Table.Th>
                <Table.Th className={`${styles.typeCol} ${styles.centerCol}`}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Type
                  </Text>
                </Table.Th>
                <Table.Th className={`${styles.timeCol} ${styles.centerCol}`}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Time
                  </Text>
                </Table.Th>
                <Table.Th className={`${styles.statusCol} ${styles.centerCol}`}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Status
                  </Text>
                </Table.Th>
                <Table.Th className={styles.centerCol}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Action
                  </Text>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>

            <Table.Tbody>
              {recentRows.map((row, idx) => (
                <Table.Tr key={idx}>
                  <Table.Td className={styles.centerCol}>
                    <Group gap="sm" wrap="nowrap" className={styles.nameGroup}>
                      <Box
                        w={32}
                        h={32}
                        className={`${styles.recentInitials} ${styles[
                          `recentInitials${row.color.charAt(0).toUpperCase()}${row.color.slice(1)}`
                        ] || ''}`}
                      >
                        {row.initials}
                      </Box>
                      <Text fw={600} size="sm" truncate>
                        {row.name}
                      </Text>
                    </Group>
                  </Table.Td>

                  <Table.Td className={`${styles.typeCol} ${styles.centerCol}`}>
                    <Text c="dimmed" size="sm">
                      {row.type}
                    </Text>
                  </Table.Td>

                  <Table.Td className={`${styles.timeCol} ${styles.centerCol}`}>
                    <Text c="dimmed" size="sm">
                      {row.time}
                    </Text>
                  </Table.Td>

                  <Table.Td className={`${styles.statusCol} ${styles.centerCol}`}>
                    <StatusPill status={row.status} />
                  </Table.Td>

                  <Table.Td className={styles.centerCol}>
                    <Group className={styles.actionGroup}>
                      {row.disabledAction ? (
                        <Button
                          variant="subtle"
                          color="gray"
                          size="xs"
                          disabled
                        >
                          Pending
                        </Button>
                      ) : row.status === 'review' ? (
                        <Button color="blue" size="xs">
                          Verify
                        </Button>
                      ) : (
                        <Button
                          variant="subtle"
                          size="xs"
                          leftSection={<IconEye size={16} />}
                        >
                          View
                        </Button>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
    );
  }

  function ShiftTodoSection() {
    return (
      <Paper p="md" withBorder radius="md">
        <Group justify="space-between" mb="sm">
          <Title order={4}>Shift To‑Do List</Title>
          <Button
            variant="light"
            color="gray"
            size="xs"
            radius="sm"
            classNames={{ root: styles.todoRemainingButton }}
          >
            {remainingTodos} Remaining
          </Button>
        </Group>

        <Stack gap="sm" className={styles.todoListStack}>
          {todos.map((item) => (
            <TodoItem
              key={item.id}
              id={item.id}
              label={item.label}
              note={item.note}
              done={item.done}
              onToggle={() => toggleTodo(item.id)}
            />
          ))}
        </Stack>

        <Button
          mt="md"
          variant="outline"
          color="blue"
          radius="md"
          fullWidth
          classNames={{ root: styles.todoAddTaskButton }}
        >
          + Add Task
        </Button>
      </Paper>
    );
  }

  // ===== Layout composition ======================================================

  return (
    <Grid gutter="md">
      <Grid.Col span={{ base: 12, lg: 8 }}>
        <Stack gap="md">
          <DigitizationUploadSection />
          <RecentIntakeTable />
        </Stack>
      </Grid.Col>

      <Grid.Col span={{ base: 12, lg: 4 }}>
        <ShiftTodoSection />
      </Grid.Col>
    </Grid>
  );
}