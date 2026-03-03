import React, { useEffect, useMemo, useState } from 'react';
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
import StatusPill, { StatusPillWithIcon } from '../../../components/nurse/StatusPill.jsx';
import { searchPatients } from '../../../services/patientService.js';
import {
  addPatientTag,
  assignToDoctor,
  getAvailableDoctors,
  getPatientTags,
  getQueue,
  checkInPatient,
  updatePatientTag,
  updateQueueEntry,
} from '../../../services/queueService.js';
import styles from './DailyQueue.module.css';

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

const formatCheckInTime = (dateTime) => {
  if (!dateTime) return '';
  try {
    return new Date(dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

const mapTag = (tag) => ({
  id: tag.id,
  name: tag.label,
  notes: tag.description,
  color: tag.color || 'blue',
  isActive: tag.is_active,
});

const mapQueueEntryToPatientCard = (entry, tags, localTriageNote = '') => ({
  id: entry.id,
  patientUserId: entry.patient,
  name: entry.patient_name || 'Unknown Patient',
  username: entry.patient_username || '',
  reason: entry.chief_complaint || '',
  status: entry.status,
  priority: entry.priority,
  assignedDoctor: entry.assigned_doctor ? String(entry.assigned_doctor) : null,
  assignedDoctorName: entry.assigned_doctor_name || null,
  triageNotes: localTriageNote,
  checkInTime: formatCheckInTime(entry.check_in_time),
  tags,
});

export default function DailyQueue() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all');

  const [openCheckInModal, setOpenCheckInModal] = useState(false);
  const [searchingPatient, setSearchingPatient] = useState(false);
  const [patientSearchResults, setPatientSearchResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [checkInForm, setCheckInForm] = useState({
    chiefComplaint: '',
    triageNotes: '',
    priority: 'medium',
  });

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [editingPatientId, setEditingPatientId] = useState(null);
  const [tagFormState, setTagFormState] = useState({});

  const [triageNotesByEntry, setTriageNotesByEntry] = useState({});

  const todayLabel = useMemo(
    () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }),
    []
  );

  // ===== Initial Queue Load =====================================================

  const loadDoctors = async (queueEntryId) => {
    if (!queueEntryId) {
      setDoctors([]);
      return;
    }

    try {
      const { data } = await getAvailableDoctors(queueEntryId);
      const availableDoctors = extractList(data?.available_doctors || data);
      setDoctors(
        availableDoctors.map((doc) => {
          const used = doc.current_patients ?? 0;
          const max = doc.max_patients ?? 0;
          const displayName = doc.doctor_name || doc.doctor_username || `Doctor #${doc.doctor}`;
          return {
            value: String(doc.doctor),
            label: `${displayName}${max ? ` (${used}/${max})` : ''}`,
            status: doc.status || 'available',
          };
        })
      );
    } catch {
      setDoctors([]);
    }
  };

  const loadQueueData = async () => {
    setQueueLoading(true);
    setErrorMessage('');

    try {
      const response = await getQueue();
      const queueEntries = extractList(response.data);

      const tagsByQueueEntry = await Promise.all(
        queueEntries.map(async (entry) => {
          try {
            const tagResponse = await getPatientTags(entry.id);
            const rawTags = extractList(tagResponse.data);
            const activeTags = rawTags.filter((tag) => tag.is_active !== false).map(mapTag);
            return { queueEntryId: entry.id, tags: activeTags };
          } catch {
            return { queueEntryId: entry.id, tags: [] };
          }
        })
      );

      const tagMap = tagsByQueueEntry.reduce((acc, current) => {
        acc[current.queueEntryId] = current.tags;
        return acc;
      }, {});

      setPatients(
        queueEntries.map((entry) =>
          mapQueueEntryToPatientCard(entry, tagMap[entry.id] || [], triageNotesByEntry[entry.id] || '')
        )
      );

      const seedEntryId = queueEntries[0]?.id;
      await loadDoctors(seedEntryId);
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.detail ||
          error?.response?.data?.error ||
          'Failed to load queue data. Please refresh.'
      );
      setPatients([]);
      setDoctors([]);
    } finally {
      setQueueLoading(false);
    }
  };

  useEffect(() => {
    loadQueueData();
  }, []);

  // ===== Event Handlers =====================================================

  // Handle patients search based on query (name, MRN, etc.)
  const handleSearchPatient = async (query) => {
    if (!query || query.trim().length < 1) {
      setPatientSearchResults([]);
      return;
    }

    setSearchingPatient(true);
    try {
      const response = await searchPatients(query.trim());
      const results = extractList(response.data);
      const mapped = results.map((item) => ({
        id: item.id,
        user: item.user,
        name: item.patient_name,
        mrn: item.medical_record_number,
        age: item.age,
        gender: item.gender,
        username: item.patient_username,
      }));
      setPatientSearchResults(mapped);
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.detail ||
          'Failed to search patients. Please try again.'
      );
      setPatientSearchResults([]);
    } finally {
      setSearchingPatient(false);
    }
  };

  // Handle checking in a patient from the modal form
  const handleCheckInPatient = async () => {
    if (!selectedPatient || !checkInForm.chiefComplaint.trim()) {
      setErrorMessage('Please select a patient and enter a chief complaint.');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    try {
      await checkInPatient({
        patient: selectedPatient.user,
        chief_complaint: checkInForm.chiefComplaint.trim(),
        priority: checkInForm.priority || 'medium',
      });

      setOpenCheckInModal(false);
      setSelectedPatient(null);
      setCheckInForm({ chiefComplaint: '', triageNotes: '', priority: 'medium' });
      setPatientSearchResults([]);
      await loadQueueData();  // reload queue to reflect new patient
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.detail ||
          error?.response?.data?.patient?.[0] ||
          'Failed to check in patient.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Handle assigning a doctor to a patient in the queue
  const handleAssignDoctor = async (queueEntryId, doctorId) => {
    setBusy(true);
    setErrorMessage('');
    try {
      await assignToDoctor(queueEntryId, {
        assigned_doctor: doctorId ? Number(doctorId) : null,
      });
      await loadQueueData();
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.assigned_doctor?.[0] ||
          error?.response?.data?.detail ||
          'Failed to assign doctor.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Handle changing patient priority in the queue
  const handlePriorityChange = async (queueEntryId, priority) => {
    if (!priority) return;

    setBusy(true);
    setErrorMessage('');
    try {
      await updateQueueEntry(queueEntryId, { priority });
      await loadQueueData();
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.priority?.[0] ||
          error?.response?.data?.detail ||
          'Failed to update priority.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Handle adding a tag to a patient in the queue
  const handleAddTag = async (queueEntryId) => {
    const formData = tagFormState[queueEntryId] || {};
    if (!formData.tag || !formData.tag.trim()) return;

    setBusy(true);
    setErrorMessage('');
    try {
      await addPatientTag(queueEntryId, {
        tag_type: 'note',
        label: formData.tag.trim(),
        description: formData.notes ? formData.notes.trim() : '',
        color: 'blue',
      });
      setTagFormState((prev) => ({
        ...prev,
        [queueEntryId]: { tag: '', notes: '' },
      }));
      setEditingPatientId(null);
      await loadQueueData();
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.detail ||
          error?.response?.data?.label?.[0] ||
          'Failed to add tag.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Handle removing a tag from a patient in the queue (soft delete by setting is_active to false)
  const handleRemoveTag = async (queueEntryId, tagId) => {
    setBusy(true);
    setErrorMessage('');
    try {
      await updatePatientTag(queueEntryId, tagId, { is_active: false });
      await loadQueueData();
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.detail || 'Failed to remove tag.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Handle updating triage notes locally for a patient (not yet saved to backend)
  const handleUpdateTriageNotes = (queueEntryId, notes) => {
    setTriageNotesByEntry((prev) => ({
      ...prev,
      [queueEntryId]: notes,
    }));

    setPatients((prev) =>
      prev.map((patient) =>
        patient.id === queueEntryId ? { ...patient, triageNotes: notes } : patient
      )
    );
  };

  // Handle changing patient status (e.g., marking as completed or cancelled)
  const handleStatusChange = async (queueEntryId, nextStatus) => {
    setBusy(true);
    setErrorMessage('');
    try {
      await updateQueueEntry(queueEntryId, { status: nextStatus });
      await loadQueueData();
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.status?.[0] ||
          error?.response?.data?.detail ||
          'Failed to update patient status.'
      );
    } finally {
      setBusy(false);
    }
  };

  // ===== Filter and Search Logic =====================================================

  // Used to filter patients based on the search query (not searching for patient to check in)
  const normalizedSearch = searchQuery.trim().toLowerCase();

  const searchFilteredPatients = patients.filter((patient) => {
    if (!normalizedSearch) return true;
    return [
      patient.name,
      patient.username,
      patient.reason,
      patient.assignedDoctorName,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(normalizedSearch);
  });

  // Filter patients by status group
  const checkedInPatients = searchFilteredPatients.filter(
    (patient) => patient.status === 'checked_in'
  );

  const inTriagePatients = searchFilteredPatients.filter(
    (patient) => patient.status === 'in_triage'
  );

  const unassignedPatients = searchFilteredPatients.filter(
    (patient) => patient.status === 'pending_assignment'
  );

  const assignedPatients = searchFilteredPatients.filter(
    (patient) =>
      patient.status !== 'pending_assignment' &&
      patient.status !== 'checked_in' &&
      patient.status !== 'in_triage' &&
      patient.status !== 'completed' &&
      patient.status !== 'cancelled'
  );

  // Apply filter tab
  const filteredCheckedIn = checkedInPatients.filter(
    (patient) => filterTab === 'all' || filterTab === 'checked_in'
  );

  const filteredInTriage = inTriagePatients.filter(
    (patient) => filterTab === 'all' || filterTab === 'in_triage'
  );

  const filteredUnassigned = unassignedPatients.filter(
    (patient) => filterTab === 'all' || filterTab === 'unassigned'
  );

  const filteredAssigned = assignedPatients.filter(
    (patient) => filterTab === 'all' || filterTab === 'assigned'
  );


  // ===== Patient Card Component =====================================================

  function PatientCard({ patient }) {
    const assignedDoctor = doctors.find((doctor) => doctor.value === patient.assignedDoctor);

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

              {/* Triage Notes - Mock data (TODO: feature/backend to be added in future) */}
              <Box>
                <Group gap={4} mb={4}>
                  <IconNotes size={14} />
                  <Text size="xs" tt="uppercase" fw={800}>
                    Triage Notes
                  </Text>
                </Group>
                <Text size="sm" c={patient.triageNotes ? "dimmed" : "gray.6"} fs={patient.triageNotes ? "normal" : "italic"}>
                  {patient.triageNotes || "No triage notes yet. Will be added during triage."}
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
                    onClick={() => setEditingPatientId(editingPatientId === patient.id ? null : patient.id)}
                  >
                    {editingPatientId === patient.id ? 'Cancel' : 'Add Tag'}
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
                            >
                              <IconX size={10} color="black" />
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
                {editingPatientId === patient.id && (
                  <Stack gap="xs" p="sm" radius="md" bg="gray.0">
                    <TextInput
                      key={`tag-input-${patient.id}`}
                      placeholder="Tag name (e.g., Diabetic, Allergy Alert)"
                      value={tagFormState[patient.id]?.tag || ''}
                      onChange={(event) => setTagFormState((prev) => ({
                        ...prev,
                        [patient.id]: { ...(prev[patient.id] || {}), tag: event.currentTarget.value },
                      }))}
                      size="xs"
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') handleAddTag(patient.id);
                      }}
                      autoFocus
                    />
                    <Textarea
                      placeholder="Notes (optional)"
                      value={tagFormState[patient.id]?.notes || ''}
                      onChange={(event) => setTagFormState((prev) => ({
                        ...prev,
                        [patient.id]: { ...(prev[patient.id] || {}), notes: event.currentTarget.value },
                      }))}
                      size="xs"
                      minRows={1}
                    />
                    <Group gap="xs">
                      <Button
                        size="xs"
                        onClick={() => handleAddTag(patient.id)}
                        leftSection={<IconPlus size={14} />}
                      >
                        Add Tag
                      </Button>
                    </Group>
                  </Stack>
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
                <Select
                  data={priorityOptions}
                  value={patient.priority}
                  onChange={(value) => handlePriorityChange(patient.id, value)}
                  size="sm"
                  radius="md"
                />
              </Box>

              {/* Doctor Assignment */}
              <Box>
                <Text size="xs" tt="uppercase" fw={800} mb={4}>
                  {patient.assignedDoctor ? 'Assigned To' : 'Assign To'}
                </Text>
                {patient.assignedDoctor ? (
                  <Stack gap="xs">
                    <Paper p="xs" bg="blue.0" radius="md" withBorder>
                      <Group justify="space-between">
                        <Group gap="xs" wrap="nowrap">
                          <Group gap={4}>
                            <IconStethoscope size={16} />
                            <Stack gap={0}>
                              <Text size="xs" fw={700}>
                                {patient.assignedDoctorName || assignedDoctor?.label || 'Assigned Doctor'}
                              </Text>
                              <StatusPill
                                type="availability"
                                status={assignedDoctor?.status || 'busy'}
                                size="xs"
                              />
                            </Stack>
                          </Group>
                        </Group>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="gray"
                          onClick={() => handleAssignDoctor(patient.id, null)}
                          aria-label="Remove doctor assignment"
                          title="Remove assignment"
                        >
                          <IconX size={14} />
                        </ActionIcon>
                      </Group>
                    </Paper>
                  </Stack>
                ) : (
                  <Select
                    placeholder="Search & Select Doctor..."
                    data={doctors.map((doctor) => ({
                      value: doctor.value,
                      label: doctor.label,
                    }))}
                    value={patient.assignedDoctor}
                    onChange={(value) => handleAssignDoctor(patient.id, value)}
                    searchable
                    size="sm"
                    radius="md"
                  />
                )}
              </Box>

              {/* Action Buttons */}
              <Stack gap="xs">
                <Text size="xs" tt="uppercase" fw={800} mb={4}>
                  Actions
                </Text>
                <Group gap="xs" wrap="wrap">
                  {patient.status === 'checked_in' && (
                    <>
                      {/* TODO: Future Triage Feature - uncomment when triage UI is ready */}
                      {/* <Button
                        size="xs"
                        color="blue"
                        leftSection={<IconEdit size={14} />}
                        onClick={() => handleStatusChange(patient.id, 'in_triage')}
                        fullWidth
                      >
                        Start Triage
                      </Button> */}
                      {/* Skip triage for now - move directly to pending assignment */}
                      <Button
                        size="xs"
                        color="blue"
                        leftSection={<IconCheck size={14} />}
                        onClick={() => handleStatusChange(patient.id, 'pending_assignment')}
                        fullWidth
                      >
                        Ready for Assignment
                      </Button>
                    </>
                  )}
                  {patient.status === 'in_triage' && (
                    <Button
                      size="xs"
                      color="blue"
                      leftSection={<IconCheck size={14} />}
                      onClick={() => handleStatusChange(patient.id, 'pending_assignment')}
                      fullWidth
                    >
                      Complete Triage
                    </Button>
                  )}
                  {patient.status === 'in_service' && (
                    <Button
                      size="xs"
                      color="green"
                      leftSection={<IconCheck size={14} />}
                      onClick={() => handleStatusChange(patient.id, 'completed')}
                      fullWidth
                    >
                      Discharge
                    </Button>
                  )}
                  {patient.status !== 'completed' && patient.status !== 'cancelled' && (
                    <Button
                      size="xs"
                      color="red"
                      variant="light"
                      leftSection={<IconX size={14} />}
                      onClick={() => handleStatusChange(patient.id, 'cancelled')}
                      fullWidth
                    >
                      Cancel Visit
                    </Button>
                  )}
                </Group>
              </Stack>

              {/* Check In Time */}
              {patient.checkInTime && (
                <Box p="xs" bg="gray.2" radius="md">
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
    <Stack gap="xl">
      {errorMessage && (
        <Alert color="red" title="Error" icon={<IconAlertCircle size={16} />}>
          {errorMessage}
        </Alert>
      )}

      {/* Modal: Check In Patient */}
      <Modal
        opened={openCheckInModal}
        onClose={() => {
          setOpenCheckInModal(false);
          setSelectedPatient(null);
          setCheckInForm({ chiefComplaint: '', triageNotes: '', priority: 'medium' });
          setPatientSearchResults([]);
          setTagFormState({});
        }}
        title="Check In Patient"
        size="lg"
      >
        <Stack gap="md">
          {errorMessage && (
            <Alert color="red" title="Queue Error" icon={<IconAlertCircle size={16} />}>
              {errorMessage}
            </Alert>
          )}
          {!selectedPatient ? (
            <>
              {/* Patient Search */}
              <Box>
                <Text size="sm" fw={600} mb={4}>
                  Search Patient by Name or MRN
                </Text>
                <TextInput
                  placeholder="e.g., John Doe or MRN-001234"
                  onChange={(event) => handleSearchPatient(event.currentTarget.value)}
                  rightSection={searchingPatient && <Loader size={16} />}
                  size="sm"
                />
              </Box>

              {/* Search Results */}
              {patientSearchResults.length > 0 && (
                <Box>
                  <Text size="sm" fw={600} mb={4}>
                    Search Results
                  </Text>
                  <Stack gap="xs">
                    {patientSearchResults.map((result) => (
                      <Paper
                        key={result.id}
                        p="sm"
                        radius="md"
                        withBorder
                        style={{ cursor: 'pointer' }}
                        onClick={() => setSelectedPatient(result)}
                        className={styles.patientSearchResult}
                      >
                        <Group justify="space-between">
                          <Stack gap={0}>
                            <Text fw={600} size="sm">
                              {result.name}
                            </Text>
                            <Text size="xs" c="dimmed">
                              {result.mrn} • Age: {result.age}
                            </Text>
                          </Stack>
                          <IconPlus size={18} />
                        </Group>
                      </Paper>
                    ))}
                  </Stack>
                </Box>
              )}
            </>
          ) : (
            <>
              {/* Selected Patient */}
              <Box p="sm" bg="blue.0" radius="md" withBorder>
                <Group justify="space-between" align="center">
                  <Stack gap={0}>
                    <Text fw={700}>{selectedPatient.name}</Text>
                    <Text size="sm" c="dimmed">
                      {selectedPatient.mrn} • Age: {selectedPatient.age}
                    </Text>
                  </Stack>
                  <Button
                    size="xs"
                    variant="subtle"
                    onClick={() => setSelectedPatient(null)}
                  >
                    Change
                  </Button>
                </Group>
              </Box>

              {/* Check In Form */}
              <Stack gap="md">
                <Box>
                  <Text size="sm" fw={600} mb={4}>
                    Chief Complaint / Reason for Visit
                  </Text>
                  <Textarea
                    placeholder="e.g., Chest pain, difficulty breathing, etc."
                    value={checkInForm.chiefComplaint}
                    onChange={(event) =>
                      setCheckInForm({
                        ...checkInForm,
                        chiefComplaint: event.currentTarget.value,
                      })
                    }
                    minRows={2}
                    size="sm"
                  />
                </Box>

                <Box>
                  <Text size="sm" fw={600} mb={4}>
                    Initial Priority
                  </Text>
                  <Select
                    data={priorityOptions}
                    value={checkInForm.priority}
                    onChange={(value) =>
                      setCheckInForm({ ...checkInForm, priority: value || 'medium' })
                    }
                    size="sm"
                  />
                </Box>

                <Box>
                  <Text size="sm" fw={600} mb={4}>
                    Initial Triage Notes (Optional)
                  </Text>
                  <Textarea
                    placeholder="e.g., Vitals, initial observations, etc."
                    value={checkInForm.triageNotes}
                    onChange={(event) =>
                      setCheckInForm({
                        ...checkInForm,
                        triageNotes: event.currentTarget.value,
                      })
                    }
                    minRows={2}
                    size="sm"
                  />
                </Box>
              </Stack>

              {/* Action Buttons */}
              <Group justify="flex-end" gap="xs">
                <Button
                  variant="outline"
                  onClick={() => {
                    setOpenCheckInModal(false);
                    setSelectedPatient(null);
                    setCheckInForm({ chiefComplaint: '', triageNotes: '', priority: 'medium' });
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCheckInPatient}
                  leftSection={<IconPlus size={16} />}
                  loading={busy}
                >
                  Check In
                </Button>
              </Group>
            </>
          )}
        </Stack>
      </Modal>

      {/* Header Section */}
      <Box>
        <Group justify="space-between" align="center" mb="md">
          <Text size="sm" c="dimmed">
            {todayLabel} • Global Intake
          </Text>
          <Button
            leftSection={<IconPlus size={18} />}
            size="md"
            onClick={() => setOpenCheckInModal(true)}
          >
            Add Patient to Queue
          </Button>
        </Group>

        <Group gap="lg">
          <Badge
            variant="light"
            color="gray"
            size="lg"
            radius="md"
            fw={900}
            leftSection={<IconCircleDot size={12} />}
          >
            {checkedInPatients.length} Checked In
          </Badge>
          <Badge
            variant="light"
            color="orange"
            size="lg"
            radius="md"
            fw={900}
            leftSection={<IconCircleDot size={12} />}
          >
            {inTriagePatients.length} In Triage
          </Badge>
          <Badge
            variant="light"
            color="yellow"
            size="lg"
            radius="md"
            fw={900}
            leftSection={<IconCircleDot size={12} />}
          >
            {unassignedPatients.length} Pending Assignment
          </Badge>
          <Badge
            variant="light"
            color="blue"
            size="lg"
            radius="md"
            fw={900}
            leftSection={<IconCircleDot size={12} />}
          >
            {assignedPatients.length} In Progress
          </Badge>
        </Group>
      </Box>

      {/* Filter Tabs and Search */}
      <Group gap="md" wrap="wrap">
        <SegmentedControl
          value={filterTab}
          onChange={setFilterTab}
          data={[
            { label: 'All Patients', value: 'all' },
            { label: 'Checked In', value: 'checked_in' },
            { label: 'In Triage', value: 'in_triage' },
            { label: 'Pending Assignment', value: 'unassigned' },
            { label: 'In Service', value: 'assigned' },
          ]}
          radius="md"
          size="xs"
          styles={{
            label: {
              fontWeight: 700,
            },
          }}
        />
        <TextInput
          placeholder="Search patients or doctors..."
          leftSection={<IconSearch size={16} />}
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          radius="md"
          size="sm"
          style={{ flex: 1, maxWidth: 400 }}
        />
      </Group>

      {/* Queue Section */}
      {queueLoading ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : (
        <>
          {/* Checked In section */}
          {(filterTab === 'all' || filterTab === 'checked_in') && filteredCheckedIn.length > 0 && (
            <Box>
              <Group gap="xs" mb="md">
                <Box className={styles.sectionDot} style={{ backgroundColor: 'var(--mantine-color-gray-5)' }} />
                <Text size="md" tt="uppercase" fw={900}>
                  Checked In (Ready for Triage)
                </Text>
              </Group>
              <Stack gap="sm">
                {filteredCheckedIn.map((patient) => (
                  <PatientCard key={patient.id} patient={patient} />
                ))}
              </Stack>
            </Box>
          )}

          {/* In Triage section - for future triage implementation */}
          {(filterTab === 'all' || filterTab === 'in_triage') && filteredInTriage.length > 0 && (
            <Box>
              <Group gap="xs" mb="md">
                <Box className={styles.sectionDot} style={{ backgroundColor: 'var(--mantine-color-orange-6)' }} />
                <Text size="md" tt="uppercase" fw={900}>
                  In Triage
                </Text>
              </Group>
              <Stack gap="sm">
                {filteredInTriage.map((patient) => (
                  <PatientCard key={patient.id} patient={patient} />
                ))}
              </Stack>
            </Box>
          )}

          {/* Pending Assignment section */}
          {(filterTab === 'all' || filterTab === 'unassigned') && filteredUnassigned.length > 0 && (
            <Box>
              <Group gap="xs" mb="md">
                <Box className={styles.sectionDot} style={{ backgroundColor: 'var(--mantine-color-yellow-6)' }} />
                <Text size="md" tt="uppercase" fw={900}>
                  Pending Assignment
                </Text>
              </Group>
              <Stack gap="sm">
                {filteredUnassigned.map((patient) => (
                  <PatientCard key={patient.id} patient={patient} />
                ))}
              </Stack>
            </Box>
          )}

          {/* Assigned/In Service section */}
          {(filterTab === 'all' || filterTab === 'assigned') && filteredAssigned.length > 0 && (
            <Box>
              <Group gap="xs" mb="md">
                <Box className={styles.sectionDot} style={{ backgroundColor: 'var(--mantine-color-green-6)' }} />
                <Text size="md" tt="uppercase" fw={900}>
                  Assigned & In Progress
                </Text>
              </Group>
              <Stack gap="sm">
                {filteredAssigned.map((patient) => (
                  <PatientCard key={patient.id} patient={patient} />
                ))}
              </Stack>
            </Box>
          )}

          {/* No Patients state */}
          {filteredCheckedIn.length === 0 && 
           filteredInTriage.length === 0 && 
           filteredUnassigned.length === 0 && 
           filteredAssigned.length === 0 && (
            <Center py="xl">
              <Stack align="center" gap="sm">
                <IconAlertCircle size={48} color="gray" />
                <Text c="dimmed" size="lg" fw={600}>
                  No patients to display
                </Text>
                <Text c="dimmed" size="sm">
                  {filterTab === 'all'
                    ? 'Add a patient to get started'
                    : 'No patients in this section'}
                </Text>
              </Stack>
            </Center>
          )}
        </>
      )}
    </Stack>
  );
}
