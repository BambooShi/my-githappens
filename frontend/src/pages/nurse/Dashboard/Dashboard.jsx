// src/pages/nurse/Dashboard/index.jsx
import React, { useState, useEffect } from 'react';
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
  TextInput,
  Textarea,
  Modal,
  Loader,
} from '@mantine/core';
import {
  IconCloudUpload,
  IconCamera,
  IconHourglassEmpty,
  IconEye,
  IconStethoscope,
  IconChartBar,
  IconUserPlus,
  IconPlus,
  IconAlertCircle,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';

// Reused components on this page
import StatusPill from '../../../components/nurse/StatusPill.jsx';
import TodoItem from '../../../components/nurse/TodoItem/TodoItem.jsx';
import { ValidatedTextInput } from '../../../components/common/ValidatedTextInput.jsx';
import styles from './Dashboard.module.css';
import { DropzoneButton } from '../../../components/ocr/DocUpload.jsx'
import { getNurseTodos, createTodo, toggleTodoComplete, deleteTodo } from '../../../services';

// ===== Helper function ========================================================
/**
 * Design Pattern - Adapter Pattern:
 * Converts a backend todo object into the UI todo shape used by components.
 * (Not conventional like in OOP, but serves the same purpose of decoupling two 
 * different data models.)
 *
 * Why this was used:
 * Keeps API field names (task_description, patient_name, completed)
 * out of rendering logic.
 *
 * Problem it solves:
 * Prevents tight coupling between backend DTOs and UI models.
 *
 * Extensibility/Maintainability impact:
 * If the API contract changes, can update this adapter once instead of
 * changing mapping code in multiple handlers/components.
 */
export const toUiTodo = (apiTodo) => ({
  id: apiTodo.id,
  label: apiTodo.task_description,
  note: apiTodo.note || '',
  patientName: apiTodo.patient_name,
  patientRoom: apiTodo.patient_room,
  done: apiTodo.completed,
})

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

  // ===== Todo State with API Integration =====================================

  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    task_description: '',
    note: '',
    patient_name: '',
    patient_room: '',
  });

  // Handler for updating newTask fields
  const updateNewTaskField = (field, value) => {
    setNewTask(prev => ({ ...prev, [field]: value }));
  };

  // Fetch todos on component mount
  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      setLoading(true);
      const response = await getNurseTodos();
      // Transform each todo from backend data to match UI format
      // Use the adapter function toUiTodo on each item in the response
      const transformedTodos = response.data.map(toUiTodo);
      setTodos(transformedTodos);
    } catch (error) {
      console.error('Failed to fetch todos:', error);
    } finally {
      setLoading(false);
    }
  };

  const remainingTodos = todos.filter((t) => !t.done).length;

  const toggleTodo = async (id) => {
    try {
      // Optimistic UI update 
      // (to remove delay while waiting for API response to make it seem like the toggle is instant)
      setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
      
      // API call
      await toggleTodoComplete(id);
    } catch (error) {
      console.error('Failed to toggle todo:', error);
      // Revert on error
      setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    }
  };

  const handleAddTask = async () => {
    // Basic validation of the state that represents the new task form
    if (!newTask.task_description.trim()) {
      return;
    }

    // Sanitize patient_room: send null when empty so backend IntegerField
    // doesn't receive an empty string and throw a type error.
    const payload = {
      ...newTask,
      patient_room: newTask.patient_room !== '' ? newTask.patient_room : null,
    };

    try {
      const response = await createTodo(payload);
      
      // Add new task to UI (using the adapter to convert from backend format to UI format)
      const newTodo = toUiTodo(response.data);
      
      setTodos((prev) => [newTodo, ...prev]);
      
      // Reset form and close modal
      setNewTask({
        task_description: '',
        note: '',
        patient_name: '',
        patient_room: '',
      });
      setAddModalOpen(false);  // Close the form after successful submission
    } catch (error) {
      console.error('Failed to create todo:', error);
      notifications.show({
        title: 'Failed to Create Task',
        message:
          error?.response?.data?.task_description?.[0] ||
          error?.response?.data?.detail ||
          error?.response?.data?.error ||
          'Something went wrong. Please try again.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    }
  };

  const handleDeleteTodo = async (id) => {
    try {
      await deleteTodo(id);
      setTodos((prev) => prev.filter((t) => t.id !== id));
    } catch (error) {
      console.error('Failed to delete todo:', error);
    }
  };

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
            <DropzoneButton/>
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
                    <StatusPill type="intake" status={row.status} size="xs" />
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

        {loading ? (
          <Box py="xl" style={{ textAlign: 'center' }}>
            <Loader size="sm" />
            <Text size="sm" c="dimmed" mt="sm">Loading tasks...</Text>
          </Box>
        ) : (
          <>
            <Stack gap="sm" className={styles.todoListStack}>
              {todos.length === 0 ? (
                <Text size="sm" c="dimmed" ta="center" py="lg">
                  No tasks yet.
                </Text>
              ) : (
                todos.map((item) => (
                  <TodoItem
                    key={item.id}
                    id={item.id}
                    label={item.label}
                    note={item.note}
                    patientName={item.patientName}
                    patientRoom={item.patientRoom}
                    done={item.done}
                    onToggle={() => toggleTodo(item.id)}
                    onDelete={() => handleDeleteTodo(item.id)}
                  />
                ))
              )}
            </Stack>

            <Button
              mt="md"
              variant="outline"
              color="blue"
              radius="md"
              fullWidth
              leftSection={<IconPlus size={16} />}
              classNames={{ root: styles.todoAddTaskButton }}
              onClick={() => setAddModalOpen(true)}
            >
              Add Task
            </Button>
          </>
        )}
      </Paper>
    );
  }

  // ===== Layout composition ======================================================

  return (
    <>
      <Grid gutter="xs" grow>
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="md" h="100%">
            <DigitizationUploadSection />
            <RecentIntakeTable />
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 4 }}>
          <ShiftTodoSection h="100%"/>
        </Grid.Col>
      </Grid>

      {/* Add Task Modal - Rendered outside to prevent focus loss */}
      <Modal
        opened={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add New Task"
        centered
        trapFocus={false}
      >
        <Stack gap="md">
          <ValidatedTextInput
            label="Task Description"
            placeholder="e.g., Administer medication to Room 302"
            required
            value={newTask.task_description}
            onChange={(e) => updateNewTaskField('task_description', e.target.value)}
            validate={(v) => !v.trim() ? 'Task description is required.' : null}
          />
          
          <Textarea
            label="Notes"
            placeholder="e.g., Due by 11:30 AM • Urgent"
            value={newTask.note}
            onChange={(e) => updateNewTaskField('note', e.target.value)}
          />

          <Group grow>
            <TextInput
              label="Patient Name"
              placeholder="Optional"
              value={newTask.patient_name}
              onChange={(e) => updateNewTaskField('patient_name', e.target.value)}
            />
            
            <TextInput
              type="number"
              label="Room Number"
              placeholder="e.g., 302"
              value={newTask.patient_room}
              onChange={(e) => updateNewTaskField('patient_room', e.target.value)}
            />
          </Group>

          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddTask}>
              Add Task
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}