import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Paper,
  Text,
  Group,
  Stack,
  Box,
  TextInput,
  Select,
  Badge,
  Avatar,
  Divider,
  SegmentedControl,
  Grid,
  ActionIcon,
  Button,
  Modal,
  Textarea,
  Loader,
  Center,
  Tooltip,
  Alert,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconSearch,
  IconUser,
  IconStethoscope,
  IconEdit,
  IconCircleDot,
  IconPlus,
  IconX,
  IconTag,
  IconAlertCircle,
  IconNotes,
  IconClock,
  IconCheck,
} from '@tabler/icons-react';
import { useLocation, useNavigate } from 'react-router-dom';
import StatusPill, { StatusPillWithIcon } from '../../../components/nurse/StatusPill.jsx';
import { searchPatients } from '../../../services/patientService.js';
import {
  addPatientTag,
  getDoctorQueue,
  getPatientTags,
  updatePatientTag,
  updateQueueEntry,
} from '../../../services/queueService.js';
import { getUserLoginStatus } from '../../../services/api.js';
import { queueAdapter } from './queue.adapters.js';
import { useQueueState } from './useQueueState.js';
import { QueueSection, EmptyQueueState } from './QueueSection.jsx';
import styles from './DailyQueue.module.css';

{/* TODO1: right now, when we fetch tags, the tags are not returned with the quee entry they are associated with when we use any DailyQueueList methods. Can we modify the code so that backend does support nested tags in queue response when we load queues, the queue entry already contains the tags. (so we can remove the batch fetch). In the DailyQueueListSerializer, I added a TODO, not sure if this is how we can implement this?     TODO2: Sometimes, the error message that always appear right below the page header, so if we are down in the page or in a model, we can't really see the error clearly. What's a good fix as a senior developer would do?  TODO3: should we also have adapters to adapt the frontend data from form or model into data suitable for sedning to API calls? for example, in handleAddTag when we call addPatientTag()  TODO4: for tags, right now, when remove, we set it to not active. But what if when we create? will that create a new entry or set an existing one to active? Should we just delete it entirely, and recreate if needed, or when we create a tag, we check if that tag exists first, and if so set it to active instead of creating a new entry? wait, but if a tag associates to a queue entry, then it's true that we will need one tag table entry per queue entry? */}
const priorityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

// Helper Component to render a tag editor form and handle its state changes
function TagEditor({ patientId, onAdd, onCancel }) {
  // Local state: Typing here ONLY re-renders this tiny box.
  // This prevents focus loss and massive dashboard lag.
  const [tagName, setTagName] = useState('');
  const [notes, setNotes] = useState('');

  const handleApply = () => {
    if (!tagName.trim()) return;
    onAdd(patientId, { name: tagName, notes: notes });
    setTagName(''); // Clear local state after adding
    setNotes('');
  };

  return (
    <Stack gap="xs" p="sm" radius="md" className={styles.tagEditorPanel}>
      <TextInput
        placeholder="Tag name (e.g., Diabetic)"
        value={tagName}
        onChange={(e) => setTagName(e.currentTarget.value)} // Safe: Local state
        size="xs"
        autoFocus // Works perfectly now because the parent is stable
        onKeyDown={(e) => e.key === 'Enter' && handleApply()}
      />
      <Textarea
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.currentTarget.value)}
        size="xs"
        minRows={1}
      />
      <Group gap="xs">
        <Button size="xs" onClick={handleApply} leftSection={<IconPlus size={14} />}>
          Add Tag
        </Button>
        <Button size="xs" variant="subtle" color="gray" onClick={onCancel}>
          Cancel
        </Button>
      </Group>
    </Stack>
  );
}

export default function DailyQueue() {
  const navigate = useNavigate();
  const location = useLocation();

  // Use custom hook for all state management
  const state = useQueueState();
  const [dischargeSuccessMessage, setDischargeSuccessMessage] = useState(
    location.state?.dischargeSuccessMessage || ''
  );

  // Memoize today's label
  const todayLabel = useMemo(
    () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }),
    []
  );

  // ===== API calls handlers =====================================================

  const doctorIdRef = useRef(null);

  const loadQueueData = async () => {
    const docId = doctorIdRef.current;
    if (!docId) return;
    state.setQueueLoading(true);

    try {
      const response = await getDoctorQueue(docId);
      const queueEntries = extractList(response.data);

      // Transforming API response to UI model using adapter with error handling
      const transformedPatients = queueEntries
        .map((entry) => {
          try {
            // Extract nested tags from entry and transform to UI model
            const entryTags = Array.isArray(entry.tags) ? entry.tags : [];
            const tags = entryTags.map(queueAdapter.toUiTag);

            // Transform entry using adapter
            return queueAdapter.toUiPatient(entry, tags, state.triageNotesByEntry[entry.id] || '');
          } catch (error) {
            console.error(`Failed to transform patient entry ${entry.id}:`, error);
            // Return null for failed transformations so we can filter them out
            return null;
          }
        })
        .filter(Boolean); // Remove any null entries from failed transformations

      state.setPatients(transformedPatients);

    } catch (error) {
      notifications.show({
        title: 'Error Loading Queue',
        message: error?.response?.data?.detail ||
          error?.response?.data?.error ||
          error?.message ||
          'Failed to load queue data. Please refresh.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      state.setPatients([]);
      state.setDoctors([]);
    } finally {
      state.setQueueLoading(false);
    }
  };

  // ===== Event Handlers =====================================================

  const handleSearchPatient = async (query) => {
    if (!query || query.trim().length < 1) {
      state.setPatientSearchResults([]);
      return;
    }

    state.setSearchingPatient(true);
    try {
      const response = await searchPatients(query.trim());
      const results = extractList(response.data);
      const mapped = results.map(queueAdapter.toUiPatientSearchResult);
      state.setPatientSearchResults(mapped);
    } catch (error) {
      notifications.show({
        title: 'Search Failed',
        message: error?.response?.data?.detail ||
          'Failed to search patients. Please try again.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      state.setPatientSearchResults([]);
    } finally {
      state.setSearchingPatient(false);
    }
  };

  const handleCheckInPatient = async () => {
    if (!state.selectedPatient || !state.checkInForm.chiefComplaint.trim()) {
      notifications.show({
        title: 'Validation Error',
        message: 'Please select a patient and enter a chief complaint.',
        color: 'orange',
        icon: <IconAlertCircle size={16} />,
      });
      return;
    }

    state.setBusy('checkIn', true);
    try {
      await checkInPatient({
        patient: state.selectedPatient.user,
        chief_complaint: state.checkInForm.chiefComplaint.trim(),
        priority: state.checkInForm.priority || 'medium',
      });

      state.resetCheckInModal();
      await loadQueueData();
    } catch (error) {
      notifications.show({
        title: 'Check-In Failed',
        message: error?.response?.data?.detail ||
          error?.response?.data?.patient?.[0] ||
          'Failed to check in patient.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      state.setBusy('checkIn', false);
    }
  };

  const handleAssignDoctor = async (queueEntryId, doctorId) => {
    state.setBusy(`assign-${queueEntryId}`, true);
    try {
      await assignToDoctor(queueEntryId, {
        assigned_doctor: doctorId ? Number(doctorId) : null,
      });
      await loadQueueData();
    } catch (error) {
      notifications.show({
        title: 'Assignment Failed',
        message: error?.response?.data?.assigned_doctor?.[0] ||
          error?.response?.data?.detail ||
          'Failed to assign doctor.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      state.setBusy(`assign-${queueEntryId}`, false);
    }
  };

  const handlePriorityChange = async (queueEntryId, priority) => {
    if (!priority) return;

    state.setBusy(`priority-${queueEntryId}`, true);
    try {
      await updateQueueEntry(queueEntryId, { priority });
      await loadQueueData();
    } catch (error) {
      notifications.show({
        title: 'Priority Update Failed',
        message: error?.response?.data?.priority?.[0] ||
          error?.response?.data?.detail ||
          'Failed to update priority.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      state.setBusy(`priority-${queueEntryId}`, false);
    }
  };

  const handleAddTag = async (queueEntryId, tagData) => {
    state.setBusy(`addTag-${queueEntryId}`, true);
    try {
      // Use adapter to convert UI tag data to API payload
      const apiPayload = queueAdapter.toApiTag(queueEntryId, tagData);
      await addPatientTag(queueEntryId, apiPayload);

      state.setEditingPatientId(null);
      await loadQueueData();
    } catch (error) {
      notifications.show({
        title: 'Failed to Add Tag',
        message: error?.response?.data?.detail ||
          error?.response?.data?.label?.[0] ||
          'Failed to add tag.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      state.setBusy(`addTag-${queueEntryId}`, false);
    }
  };

  const handleRemoveTag = async (queueEntryId, tagId) => {
    state.setBusy(`removeTag-${queueEntryId}`, true);
    try {
      await updatePatientTag(queueEntryId, tagId, { is_active: false });
      await loadQueueData();
    } catch (error) {
      notifications.show({
        title: 'Failed to Remove Tag',
        message: error?.response?.data?.detail || 'Failed to remove tag.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      state.setBusy(`removeTag-${queueEntryId}`, false);
    }
  };

  // For future usage when triage notes for a queue entry gets updated
  // Triage notes will likely be edited else where and not in the patient card
  const handleUpdateTriageNotes = (queueEntryId, notes) => {
    state.setTriageNotesByEntry((prev) => ({
      ...prev,
      [queueEntryId]: notes,
    }));

    state.setPatients((prev) =>
      prev.map((patient) =>
        patient.id === queueEntryId ? { ...patient, triageNotes: notes } : patient
      )
    );
  };

  const handleStatusChange = async (queueEntryId, nextStatus) => {
    state.setBusy(`status-${queueEntryId}`, true);
    try {
      await updateQueueEntry(queueEntryId, { status: nextStatus });
      await loadQueueData();
    } catch (error) {
      notifications.show({
        title: 'Status Update Failed',
        message: error?.response?.data?.status?.[0] ||
          error?.response?.data?.detail ||
          'Failed to update patient status.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      state.setBusy(`status-${queueEntryId}`, false);
    }
  };

  // ===== Initialization of queue =====================================================

  useEffect(() => {
    getUserLoginStatus()
      .then((res) => {
        doctorIdRef.current = res?.data?.user_id;
        loadQueueData();
      })
      .catch(() => {
        notifications.show({
          title: 'Error',
          message: 'Failed to identify your account. Please refresh.',
          color: 'red',
          icon: <IconAlertCircle size={16} />,
        });
      });
  }, []);

  useEffect(() => {
    if (location.state?.dischargeSuccessMessage) {
      setDischargeSuccessMessage(location.state.dischargeSuccessMessage);
    }
  }, [location.state]);


  // ===== PatientCard Component =====================================================

  function PatientCard({ patient }) {
    const assignedDoctor = state.doctors.find((doctor) => doctor.value === patient.assignedDoctor);

    return (
      <Paper p="lg" withBorder radius="lg" className={styles.patientCard}>
        {/* Card header with patient name, status, and priority */}
        <Group justify="space-between" mb="md">
          <Group gap="md" wrap="nowrap">
            <Avatar size="lg" radius="xl" color="blue">
              <IconUser size={24} />
            </Avatar>
            <Stack gap={2}>
              <Text fw={700} size="md">
                {patient.name}
              </Text>
              <Text size="xs" c="dimmed">
                @{patient.username || 'unknown'} • Queue ID: {patient.id}
              </Text>
            </Stack>
          </Group>
          <Group gap="xs" wrap="nowrap">
            <StatusPillWithIcon type="queue" status={patient.status} size="sm" />
            <StatusPill type="priority" status={patient.priority} size="sm" showIcon={true} />
          </Group>
        </Group>

        <Divider my="md" />

        <Grid gutter="md">
          {/* Left Column: Patient Reason, Triage Notes, & Tags */}
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Stack gap="md">
              {/* Reason for Visit */}
              <Box>
                <Text size="xs" tt="uppercase" fw={800} mb={4}>
                  Reason for Visit
                </Text>
                <Text size="sm" fs="italic" c="dimmed">
                  "{patient.reason || 'No chief complaint'}"
                </Text>
              </Box>

              {/* Triage Notes */}
              <Box>
                <Group gap={4} mb={4}>
                  <IconNotes size={14} />
                  <Text size="xs" tt="uppercase" fw={800}>
                    Triage Notes
                  </Text>
                </Group>
                <Text size="sm" c={patient.triageNotes ? "dimmed" : "gray.6"} fs={patient.triageNotes ? "normal" : "italic"}>
                  {patient.triageNotes || "No triage notes."}
                </Text>
              </Box>

              {/* Tags Section */}
              <Box>
                <Group gap={4} justify="space-between" mb={8}>
                  <Group gap={4}>
                    <IconTag size={14} />
                    <Text size="xs" tt="uppercase" fw={800}>
                      Tags ({patient.tags.length})
                    </Text>
                  </Group>
                  <Button
                    size="xs"
                    variant="subtle"
                    onClick={() => state.setEditingPatientId(state.editingPatientId === patient.id ? null : patient.id)}
                  >
                    {state.editingPatientId === patient.id ? 'Cancel' : 'Add Tag'}
                  </Button>
                </Group>

                {/* Display Existing Tags */}
                {patient.tags.length > 0 && (
                  <Group gap="xs" mb="sm" wrap="wrap">
                    {patient.tags.map((tag) => (
                      <Tooltip key={tag.id} label={tag.notes || 'No notes'} withArrow>
                        <Badge
                          variant="light"
                          color={tag.color}
                          size="sm"
                          radius="md"
                          rightSection={
                            <ActionIcon
                              size="xs"
                              color="inherit"
                              radius="xl"
                              variant="transparent"
                              onClick={() => handleRemoveTag(patient.id, tag.id)}
                              loading={state.isBusy(`removeTag-${patient.id}`)}
                            >
                              <IconX size={10} className={styles.tagCloseIcon} />
                            </ActionIcon>
                          }
                        >
                          {tag.name}
                        </Badge>
                      </Tooltip>
                    ))}
                  </Group>
                )}

                {/* Add New Tag Form */}
                {state.editingPatientId === patient.id && (
                  <TagEditor 
                    patientId={patient.id} 
                    onAdd={handleAddTag} 
                    onCancel={() => state.setEditingPatientId(null)}
                  />
                )}
              </Box>
            </Stack>
          </Grid.Col>

          {/* Right Column: Priority, Doctor Assignment & Actions */}
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Stack gap="md">
              {/* Priority Selector */}
              <Box>
                <Text size="xs" tt="uppercase" fw={800} mb={4}>
                  Priority
                </Text>
                <Paper p="xs" radius="md" withBorder className={styles.selectedPatientBox}>
                  <Group gap="xs" wrap="nowrap">
                    <Text size="xs" fw={700} tt="capitalize">
                      {patient.priority}
                    </Text>
                  </Group>
                </Paper>
              </Box>

              {/* Assigned Doctor (read-only for doctor view) */}
              <Box>
                <Text size="xs" tt="uppercase" fw={800} mb={4}>
                  Assigned Doctor
                </Text>
                <Paper p="xs" radius="md" withBorder className={styles.assignedDoctorBox}>
                  <Group gap="xs" wrap="nowrap">
                    <IconStethoscope size={16} />
                    <Text size="xs" fw={700}>
                      {patient.assignedDoctorName || 'You'}
                    </Text>
                  </Group>
                </Paper>
              </Box>

              {/* Action Buttons */}
              <Stack gap="xs">
                <Text size="xs" tt="uppercase" fw={800} mb={4}>
                  Actions
                </Text>
                <Group gap="xs" wrap="wrap">
                  {patient.status === 'checked_in' && (
                    <Button
                      size="xs"
                      color="blue"
                      leftSection={<IconCheck size={14} />}
                      onClick={() => handleStatusChange(patient.id, 'pending_assignment')}
                      fullWidth
                      loading={state.isBusy(`status-${patient.id}`)}
                    >
                      Ready for Assignment
                    </Button>
                  )}
                  {patient.status === 'in_triage' && (
                    <Button
                      size="xs"
                      color="blue"
                      leftSection={<IconCheck size={14} />}
                      onClick={() => handleStatusChange(patient.id, 'pending_assignment')}
                      fullWidth
                      loading={state.isBusy(`status-${patient.id}`)}
                    >
                      Complete Triage
                    </Button>
                  )}
                  {patient.status === 'in_service' && (
                    <Button
                      size="xs"
                      color="blue"
                      leftSection={<IconEdit size={14} />}
                      onClick={() => navigate(`/doctor/sessions/${patient.id}`, {
                        state: {
                          queueEntryId: patient.id,
                          patientUserId: patient.patientUserId,
                          patientName: patient.name,
                        },
                      })}
                      fullWidth
                    >
                      Start Session
                    </Button>
                  )}
                  {/* {patient.status === 'in_service' && (
                    <Button
                      size="xs"
                      color="green"
                      leftSection={<IconCheck size={14} />}
                      onClick={() => handleStatusChange(patient.id, 'completed')}
                      fullWidth
                      loading={state.isBusy(`status-${patient.id}`)}
                    >
                      Discharge
                    </Button>
                  )} */}

                  {patient.status !== 'completed' && patient.status !== 'cancelled' && (
                    <Button
                      size="xs"
                      color="red"
                      variant="light"
                      leftSection={<IconX size={14} />}
                      onClick={() => handleStatusChange(patient.id, 'cancelled')}
                      fullWidth
                      loading={state.isBusy(`status-${patient.id}`)}
                    >
                      Cancel Visit
                    </Button>
                  )}
                </Group>
              </Stack>

              {/* Check In Time */}
              {patient.checkInTime && (
                <Box p="xs" radius="md" className={styles.checkInTimeBox}>
                  <Group gap={4}>
                    <IconClock size={14} />
                    <Text size="xs" fw={600}>
                      Check-in Time: {patient.checkInTime}
                    </Text>
                  </Group>
                </Box>
              )}
            </Stack>
          </Grid.Col>
        </Grid>
      </Paper>
    );
  }

  return (
    <Stack gap="xl" className={styles.queueRoot}>
      {/* Header Section */}
      <Box>
        <Group justify="space-between" align="center" mb="md">
          <Text size="sm" c="dimmed">
            {todayLabel} • My Assigned Patients
          </Text>
        </Group>

        {dischargeSuccessMessage ? (
          <Alert
            color="green"
            variant="light"
            icon={<IconCheck size={16} />}
            title="Success"
            withCloseButton
            onClose={() => setDischargeSuccessMessage('')}
            mb="md"
          >
            {dischargeSuccessMessage}
          </Alert>
        ) : null}

        <Group gap="lg">
          <Badge
            variant="light"
            color="blue"
            size="lg"
            radius="md"
            fw={900}
            leftSection={<IconCircleDot size={12} />}
          >
            {state.statusGroupCounts.inService} In Progress
          </Badge>
        </Group>
      </Box>

      {/* Search */}
      <Group gap="md" wrap="wrap">
        <TextInput
          placeholder="Search patients..."
          leftSection={<IconSearch size={16} />}
          value={state.searchQuery}
          onChange={(event) => state.setSearchQuery(event.target.value)}
          radius="md"
          size="sm"
          style={{ flex: 1, maxWidth: 400 }}
        />
      </Group>

      {/* Queue Section */}
      {state.queueLoading ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : (
        <>
          {/* Assigned/In Service section */}
          <QueueSection
            title="My Patients — In Progress"
            dotColor="var(--mantine-color-green-6)"
            patients={state.filteredStatusGroups.inService}
            renderCard={(patient) => <PatientCard key={patient.id} patient={patient} />}
          />

          {/* No Patients state */}
          <EmptyQueueState
            hasAnyPatients={state.filteredStatusGroups.inService.length > 0}
            filterTab={state.filterTab}
          />
        </>
      )}
    </Stack>
  );
}
