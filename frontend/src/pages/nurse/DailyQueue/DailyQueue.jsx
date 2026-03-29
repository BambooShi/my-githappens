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
  IconMicrophone,
  IconPlayerStop,
} from '@tabler/icons-react';
import { useLocation, useNavigate } from 'react-router-dom';
import StatusPill, { StatusPillWithIcon } from '../../../components/nurse/StatusPill.jsx';
import { searchPatients } from '../../../services/patientService.js';
import {
  addPatientTag,
  assignToDoctor,
  getPatientTags,
  getQueue,
  checkInPatient,
  updatePatientTag,
  updateQueueEntry,
} from '../../../services/queueService.js';
import { getAllDoctorAvailability } from '../../../services/doctorService.js';
import { transcribeAudio } from '../../../services/api.js';
import { queueAdapter } from './queue.adapters.js';
import { useQueueState } from './useQueueState.js';
import { QueueSection, EmptyQueueState } from './QueueSection.jsx';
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

const isDoctorAssignmentLocked = (status) => (
  status === 'checked_in' || status === 'in_triage'
);

const getDoctorOptionMeta = (doctor) => {
  const status = doctor?.status || 'available';
  const used = Number(doctor?.current_patients ?? 0);
  const max = Number(doctor?.max_patients ?? 0);
  const atCapacity = max > 0 && used >= max;

  if (status === 'on_break') {
    return { statusLabel: 'On break', statusColor: 'orange', disabled: true, reason: 'On break' };
  }
  if (status === 'offline') {
    return { statusLabel: 'Offline', statusColor: 'gray', disabled: true, reason: 'Offline' };
  }
  if (status === 'busy' || atCapacity) {
    return { statusLabel: 'Busy', statusColor: 'red', disabled: true, reason: atCapacity ? 'Full load' : 'Busy' };
  }

  return { statusLabel: 'Available', statusColor: 'green', disabled: false, reason: 'Available' };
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
  // Use custom hook for all state management
  const state = useQueueState();
  const location = useLocation();  // reads state passed via navigation, e.g. { state: { focusQueueEntryId: 123 } }
  const navigate = useNavigate();
  const pendingFocusQueueIdRef = useRef(
    location?.state?.focusQueueEntryId ? Number(location.state.focusQueueEntryId) : null
  );  // use ref helps store the pending focus queue ID without causing re-renders when it changes
  // Voice recording state for Chief Complaint
  const [isMicRecordingChief, setIsMicRecordingChief] = useState(false);
  const [isTranscribingChief, setIsTranscribingChief] = useState(false);
  const chiefMediaRecorderRef = useRef(null);
  const chiefAudioChunksRef = useRef([]);
  const chiefStreamRef = useRef(null);

  // Voice recording state for Triage Notes
  const [isMicRecordingTriage, setIsMicRecordingTriage] = useState(false);
  const [isTranscribingTriage, setIsTranscribingTriage] = useState(false);
  const triageMediaRecorderRef = useRef(null);
  const triageAudioChunksRef = useRef([]);
  const triageStreamRef = useRef(null);

  // Memoize today's label
  const todayLabel = useMemo(
    () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }),
    []
  );

  // ===== API calls handlers =====================================================

  const loadDoctors = async (queueEntryId) => {
    if (!queueEntryId) {
      state.setDoctors([]);
      return;
    }

    try {
      const { data } = await getAllDoctorAvailability();
      const doctorList = extractList(data?.available_doctors || data);

      state.setDoctors(
        doctorList.map((doc) => {
          const used = Number(doc.current_patients ?? 0);
          const max = Number(doc.max_patients ?? 0);
          const displayName = doc.doctor_name || doc.doctor_username || `Doctor #${doc.doctor}`;
          const meta = getDoctorOptionMeta(doc);

          return {
            value: String(doc.doctor),
            label: displayName,
            loadLabel: max > 0 ? `(${used}/${max})` : '',
            status: doc.status || 'available',
            statusLabel: meta.statusLabel,
            statusColor: meta.statusColor,
            reason: meta.reason,
            used,
            max,
            disabled: meta.disabled,
          };
        })
      );
    } catch (error) {
      notifications.show({
        title: 'Error Loading Doctors',
        message: error?.response?.data?.detail ||
                 error?.response?.data?.error ||
                 error?.message || 'Failed to load doctors. Please refresh.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      state.setDoctors([]);
    }
  };

  const loadQueueData = async () => {
    state.setQueueLoading(true);

    try {
      const response = await getQueue();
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

      // After loading patients, if there's a pending focus queue ID (e.g., from navigation), scroll to that patient card
      if (pendingFocusQueueIdRef.current) {
        const queueId = pendingFocusQueueIdRef.current;
        setTimeout(() => {
          const focusedCard = document.getElementById(`queue-entry-${queueId}`);
          if (focusedCard) {
            focusedCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 150);
        // Clear the pending focus ID after attempting to scroll, so it doesn't interfere with future loads
        pendingFocusQueueIdRef.current = null;
      }

      // Load doctors for the first patient
      const seedEntryId = queueEntries[0]?.id;
      await loadDoctors(seedEntryId);
    } catch (error) {
      notifications.show({
        title: 'Error Loading Queue',
        message: error?.response?.data?.detail ||
                 error?.response?.data?.error ||
                 error?.message || 'Failed to load queue data. Please refresh.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      state.setPatients([]);
      state.setDoctors([]);
    } finally {
      state.setQueueLoading(false);
    }
  };

  // ===== Voice Recording Handlers - Chief Complaint ============================

  const cleanupChiefRecording = () => {
    if (chiefStreamRef.current) {
      chiefStreamRef.current.getTracks().forEach((track) => track.stop());
      chiefStreamRef.current = null;
    }
    chiefMediaRecorderRef.current = null;
    chiefAudioChunksRef.current = [];
    setIsMicRecordingChief(false);
  };

  const startChiefRecording = async () => {
    if (isMicRecordingChief || isTranscribingChief) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chiefStreamRef.current = stream;
      chiefAudioChunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream);
      chiefMediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chiefAudioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        try {
          setIsMicRecordingChief(false);
          setIsTranscribingChief(true);

          const audioBlob = new Blob(chiefAudioChunksRef.current, { type: 'audio/webm' });
          const formData = new FormData();
          formData.append('audio', audioBlob, 'chief-complaint.webm');

          const response = await transcribeAudio(formData);
          const transcript = response?.data?.text?.trim();

          if (transcript) {
            state.setCheckInForm({
              ...state.checkInForm,
              chiefComplaint: state.checkInForm.chiefComplaint 
                ? `${state.checkInForm.chiefComplaint}\n${transcript}`
                : transcript,
            });
          }
        } catch (error) {
          notifications.show({
            title: 'Transcription Error',
            message: error?.response?.data?.error ||
              'Failed to transcribe chief complaint. Please try again.',
            color: 'red',
            icon: <IconAlertCircle size={16} />,
          });
        } finally {
          setIsTranscribingChief(false);
          cleanupChiefRecording();
        }
      };

      mediaRecorder.start();
      setIsMicRecordingChief(true);
    } catch (error) {
      notifications.show({
        title: 'Microphone Error',
        message: 'Unable to access microphone. Please allow microphone permissions and try again.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      cleanupChiefRecording();
    }
  };

  const stopChiefRecording = () => {
    if (chiefMediaRecorderRef.current && isMicRecordingChief) {
      chiefMediaRecorderRef.current.stop();
    }
  };

  // ===== Voice Recording Handlers - Triage Notes ================================

  const cleanupTriageRecording = () => {
    if (triageStreamRef.current) {
      triageStreamRef.current.getTracks().forEach((track) => track.stop());
      triageStreamRef.current = null;
    }
    triageMediaRecorderRef.current = null;
    triageAudioChunksRef.current = [];
    setIsMicRecordingTriage(false);
  };

  const startTriageRecording = async () => {
    if (isMicRecordingTriage || isTranscribingTriage) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      triageStreamRef.current = stream;
      triageAudioChunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream);
      triageMediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          triageAudioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        try {
          setIsMicRecordingTriage(false);
          setIsTranscribingTriage(true);

          const audioBlob = new Blob(triageAudioChunksRef.current, { type: 'audio/webm' });
          const formData = new FormData();
          formData.append('audio', audioBlob, 'triage-notes.webm');

          const response = await transcribeAudio(formData);
          const transcript = response?.data?.text?.trim();

          if (transcript) {
            state.setCheckInForm({
              ...state.checkInForm,
              triageNotes: state.checkInForm.triageNotes 
                ? `${state.checkInForm.triageNotes}\n${transcript}`
                : transcript,
            });
          }
        } catch (error) {
          notifications.show({
            title: 'Transcription Error',
            message: error?.response?.data?.error ||
              'Failed to transcribe triage notes. Please try again.',
            color: 'red',
            icon: <IconAlertCircle size={16} />,
          });
        } finally {
          setIsTranscribingTriage(false);
          cleanupTriageRecording();
        }
      };

      mediaRecorder.start();
      setIsMicRecordingTriage(true);
    } catch (error) {
      notifications.show({
        title: 'Microphone Error',
        message: 'Unable to access microphone. Please allow microphone permissions and try again.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      cleanupTriageRecording();
    }
  };

  const stopTriageRecording = () => {
    if (triageMediaRecorderRef.current && isMicRecordingTriage) {
      triageMediaRecorderRef.current.stop();
    }
  };

  const handleCloseCheckInModal = () => {
    // Stop any active recordings
    if (isMicRecordingChief) {
      stopChiefRecording();
    }
    if (isMicRecordingTriage) {
      stopTriageRecording();
    }
    // Clean up resources
    cleanupChiefRecording();
    cleanupTriageRecording();
    // Reset modal state
    state.resetCheckInModal();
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
                 error?.response?.data?.error ||
                 error?.message || 'Failed to search patients. Please try again.',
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
        color: 'red',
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

      handleCloseCheckInModal();
      await loadQueueData();
    } catch (error) {
      notifications.show({
        title: 'Check-In Failed',
        message: error?.response?.data?.detail ||
                 error?.response?.data?.error ||
                 error?.message || 'Failed to check in patient.',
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
        message: error?.response?.data?.detail ||
                 error?.response?.data?.error ||
                 error?.message || 'Failed to assign doctor.',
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
        message: error?.response?.data?.detail ||
                 error?.response?.data?.error ||
                 error?.message || 'Failed to update priority.',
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
                 error?.response?.data?.error ||
                 error?.message || 'Failed to add tag.',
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
        message: error?.response?.data?.detail ||
                 error?.response?.data?.error ||
                 error?.message || 'Failed to remove tag.',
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
        message: error?.response?.data?.detail ||
                 error?.response?.data?.error ||
                 error?.message || 'Failed to update patient status.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      state.setBusy(`status-${queueEntryId}`, false);
    }
  };

  const navigateToTriage = (patient) => {
    navigate(`/nurse/triage/${patient.id}`, {
      state: {
        queueEntryId: patient.id,
        patientUserId: patient.patientUserId,
        patientName: patient.name,
      },
    });
  };

  // ===== Initialization of queue =====================================================

  useEffect(() => {
    loadQueueData();
  }, []);

  useEffect(() => {
    if (location?.state?.focusQueueEntryId) {
      pendingFocusQueueIdRef.current = Number(location.state.focusQueueEntryId);
    }
  }, [location?.state?.focusQueueEntryId]);

  // Cleanup recording streams when modal closes
  useEffect(() => {
    return () => {
      cleanupChiefRecording();
      cleanupTriageRecording();
    };
  }, []);


  // ===== PatientCard Component =====================================================

  function PatientCard({ patient }) {
    const assignedDoctor = state.doctors.find((doctor) => doctor.value === patient.assignedDoctor);
    const isAssignmentLocked = isDoctorAssignmentLocked(patient.status);

    return (
      <Paper
        id={`queue-entry-${patient.id}`}
        p="lg"
        withBorder
        radius="lg"
        className={styles.patientCard}
      >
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
                <Select
                  data={priorityOptions}
                  value={patient.priority}
                  onChange={(value) => handlePriorityChange(patient.id, value)}
                  size="sm"
                  radius="md"
                  disabled={state.isBusy(`priority-${patient.id}`)}
                  classNames={{
                    input: styles.darkQueueSelectInput,
                    dropdown: styles.darkQueueSelectDropdown,
                    option: styles.darkQueueSelectOption,
                  }}
                />
              </Box>

              {/* Doctor Assignment */}
              <Box>
                <Text size="xs" tt="uppercase" fw={800} mb={4}>
                  {patient.assignedDoctor ? 'Assigned To' : 'Assign To'}
                </Text>
                {patient.assignedDoctor ? (
                  <Stack gap="xs">
                    <Paper p="xs" radius="md" withBorder className={styles.assignedDoctorBox}>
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
                          loading={state.isBusy(`assign-${patient.id}`)}
                          disabled={isAssignmentLocked}
                        >
                          <IconX size={14} />
                        </ActionIcon>
                      </Group>
                    </Paper>
                  </Stack>
                ) : (
                  <Select
                    placeholder="Search & Select Doctor..."
                    data={state.doctors}
                    value={patient.assignedDoctor ? String(patient.assignedDoctor) : null}
                    onChange={(value) => handleAssignDoctor(patient.id, value)}
                    searchable
                    size="sm"
                    radius="md"
                    disabled={state.isBusy(`assign-${patient.id}`) || isAssignmentLocked}
                    renderOption={({ option }) => (
                      <Group justify="space-between" wrap="nowrap" w="100%">
                        <Group gap="xs" wrap="nowrap">
                          <Box
                            w={8}
                            h={8}
                            style={{
                              borderRadius: 999,
                              backgroundColor: `var(--mantine-color-${option.statusColor}-6)`,
                              flexShrink: 0,
                            }}
                          />
                          <Text size="sm" truncate>
                            {option.label} {option.loadLabel}
                          </Text>
                        </Group>
                        <Text size="xs" c="dimmed" ta="right">
                          {option.reason}
                        </Text>
                      </Group>
                    )}
                    classNames={{
                      input: styles.darkQueueSelectInput,
                      dropdown: styles.darkQueueSelectDropdown,
                      option: styles.darkQueueSelectOption,
                    }}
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
                    <Button
                      size="xs"
                      color="blue"
                      leftSection={<IconEdit size={14} />}
                      onClick={() => navigateToTriage(patient)}
                      fullWidth
                    >
                      Start Triage
                    </Button>
                  )}
                  {patient.status === 'in_triage' && (
                    <Button
                      size="xs"
                      color="blue"
                      leftSection={<IconEdit size={14} />}
                      onClick={() => navigateToTriage(patient)}
                      fullWidth
                    >
                      Continue Triage
                    </Button>
                  )}
                  {patient.status === 'in_service' && (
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
                  )}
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

  // ==== Function to navigate to patient registration page ==================================
  const navigatePatientRegistration = () => {
    navigate('/register');
  }

  return (
    <Stack gap="xl" className={styles.queueRoot}>
      {/* Modal: Check In Patient */}
      <Modal
        opened={state.openCheckInModal}
        onClose={handleCloseCheckInModal}
        title="Check In Patient"
        size="lg"
        classNames={{
          content: styles.darkModalContent,
          header: styles.darkModalHeader,
          title: styles.darkModalTitle,
          body: styles.darkModalBody,
        }}
      >
        <Stack gap="md">
          {!state.selectedPatient ? (
            <>
              {/* Patient Search */}
              <Box>
                <Text size="sm" fw={600} mb={4}>
                  Search Patient by Name or MRN
                </Text>
                <TextInput
                  placeholder="e.g., John Doe or MRN-AB00-1234"
                  onChange={(event) => handleSearchPatient(event.currentTarget.value)}
                  rightSection={state.searchingPatient && <Loader size={16} />}
                  size="sm"
                />
              </Box>

              {/* Search Results */}
              {state.patientSearchResults.length > 0 && (
                <Box>
                  <Text size="sm" fw={600} mb={4}>
                    Search Results
                  </Text>
                  <Stack gap="xs">
                    {state.patientSearchResults.map((result) => (
                      <Paper
                        key={result.id}
                        p="sm"
                        radius="md"
                        withBorder
                        style={{ cursor: 'pointer' }}
                        onClick={() => state.setSelectedPatient(result)}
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

              {/* Register New Patient Button */}
              <Divider label="OR" labelPosition="center" />
              <Button
                variant="light"
                color="blue"
                leftSection={<IconPlus size={16} />}
                onClick={navigatePatientRegistration}
                fullWidth
              >
                Register New Patient
              </Button>
            </>
          ) : (
            <>
              {/* Selected Patient */}
              <Paper p="sm" radius="md" withBorder className={styles.selectedPatientBox}>
                <Group justify="space-between" align="center">
                  <Stack gap={0}>
                    <Text fw={700}>{state.selectedPatient.name}</Text>
                    <Text size="sm" c="dimmed">
                      {state.selectedPatient.mrn} • Age: {state.selectedPatient.age}
                    </Text>
                  </Stack>
                  <Button
                    size="xs"
                    variant="subtle"
                    onClick={() => state.setSelectedPatient(null)}
                  >
                    Change
                  </Button>
                </Group>
              </Paper>

              {/* Check In Form */}
              <Stack gap="md">
                <Box>
                  <Group gap="xs" align="center" mb={4}>
                    <Text size="sm" fw={600}>Reason for Visit</Text>
                    <Text size="sm" fw={700} c="red">*</Text>
                    <ActionIcon
                      size="sm"
                      variant="light"
                      color={isMicRecordingChief ? 'red' : 'blue'}
                      onClick={isMicRecordingChief ? stopChiefRecording : startChiefRecording}
                      disabled={isTranscribingChief || state.isBusy('checkIn')}
                      aria-label={isMicRecordingChief ? 'Stop recording' : 'Start voice scribe'}
                    >
                      {isMicRecordingChief ? <IconPlayerStop size={14} /> : <IconMicrophone size={14} />}
                    </ActionIcon>
                  </Group>
                  <Textarea
                    placeholder="e.g., Chest pain, difficulty breathing, etc."
                    value={state.checkInForm.chiefComplaint}
                    onChange={(event) =>
                      state.setCheckInForm({
                        ...state.checkInForm,
                        chiefComplaint: event.currentTarget.value,
                      })
                    }
                    minRows={2}
                    size="sm"
                  />
                  {(isMicRecordingChief || isTranscribingChief) && (
                    <Text size="xs" c="dimmed" mt={4}>
                      Use microphone for auto-fill, then edit if needed.
                    </Text>
                  )}
                </Box>

                <Box>
                  <Text size="sm" fw={600} mb={4}>
                    Initial Priority
                  </Text>
                  <Select
                    data={priorityOptions}
                    value={state.checkInForm.priority}
                    onChange={(value) =>
                      state.setCheckInForm({ ...state.checkInForm, priority: value || 'medium' })
                    }
                    size="sm"
                    classNames={{
                      input: styles.darkModalSelectInput,
                      dropdown: styles.darkModalSelectDropdown,
                      option: styles.darkModalSelectOption,
                    }}
                  />
                </Box>

                <Box>
                  <Group gap="xs" align="center" mb={4}>
                    <Text size="sm" fw={600}>Initial Triage Notes (Optional)</Text>
                    <ActionIcon
                      size="sm"
                      variant="light"
                      color={isMicRecordingTriage ? 'red' : 'blue'}
                      onClick={isMicRecordingTriage ? stopTriageRecording : startTriageRecording}
                      disabled={isTranscribingTriage || state.isBusy('checkIn')}
                      aria-label={isMicRecordingTriage ? 'Stop recording' : 'Start voice scribe'}
                    >
                      {isMicRecordingTriage ? <IconPlayerStop size={14} /> : <IconMicrophone size={14} />}
                    </ActionIcon>
                  </Group>
                  <Textarea
                    placeholder="e.g., Vitals, initial observations, etc."
                    value={state.checkInForm.triageNotes}
                    onChange={(event) =>
                      state.setCheckInForm({
                        ...state.checkInForm,
                        triageNotes: event.currentTarget.value,
                      })
                    }
                    minRows={2}
                    size="sm"
                  />
                  {(isMicRecordingTriage || isTranscribingTriage) && (
                    <Text size="xs" c="dimmed" mt={4}>
                      Use microphone for auto-fill, then edit if needed.
                    </Text>
                  )}
                </Box>
              </Stack>

              {/* Action Buttons */}
              <Group justify="flex-end" gap="xs">
                <Button
                  variant="outline"
                  onClick={handleCloseCheckInModal}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCheckInPatient}
                  leftSection={<IconPlus size={16} />}
                  loading={state.isBusy('checkIn')}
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
            onClick={() => state.setOpenCheckInModal(true)}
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
            {state.statusGroupCounts.checkedIn} Checked In
          </Badge>
          <Badge
            variant="light"
            color="orange"
            size="lg"
            radius="md"
            fw={900}
            leftSection={<IconCircleDot size={12} />}
          >
            {state.statusGroupCounts.inTriage} In Triage
          </Badge>
          <Badge
            variant="light"
            color="yellow"
            size="lg"
            radius="md"
            fw={900}
            leftSection={<IconCircleDot size={12} />}
          >
            {state.statusGroupCounts.pending} Pending Assignment
          </Badge>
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

      {/* Filter Tabs and Search */}
      <Group gap="md" wrap="wrap">
        <SegmentedControl
          value={state.filterTab}
          onChange={state.setFilterTab}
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
          {/* Checked In section */}
          <QueueSection
            title="Checked In (Ready for Triage)"
            dotColor="var(--mantine-color-gray-5)"
            patients={state.filteredStatusGroups.checkedIn}
            renderCard={(patient) => <PatientCard key={patient.id} patient={patient} />}
          />

          {/* In Triage section */}
          <QueueSection
            title="In Triage"
            dotColor="var(--mantine-color-orange-6)"
            patients={state.filteredStatusGroups.inTriage}
            renderCard={(patient) => <PatientCard key={patient.id} patient={patient} />}
          />

          {/* Pending Assignment section */}
          <QueueSection
            title="Pending Assignment"
            dotColor="var(--mantine-color-yellow-6)"
            patients={state.filteredStatusGroups.pending}
            renderCard={(patient) => <PatientCard key={patient.id} patient={patient} />}
          />

          {/* Assigned/In Service section */}
          <QueueSection
            title="Assigned & In Progress"
            dotColor="var(--mantine-color-green-6)"
            patients={state.filteredStatusGroups.inService}
            renderCard={(patient) => <PatientCard key={patient.id} patient={patient} />}
          />

          {/* No Patients state */}
          <EmptyQueueState
            hasAnyPatients={
              state.filteredStatusGroups.checkedIn.length > 0 ||
              state.filteredStatusGroups.inTriage.length > 0 ||
              state.filteredStatusGroups.pending.length > 0 ||
              state.filteredStatusGroups.inService.length > 0
            }
            filterTab={state.filterTab}
          />
        </>
      )}
    </Stack>
  );
}
