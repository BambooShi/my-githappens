import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Table,
  Group,
  Text,
  Box,
  Title,
  Button,
  TextInput,
  Paper,
  Divider,
  Switch,
  Modal,
  Stack,
  Select,
  ActionIcon,
  Alert,
} from '@mantine/core';
import { IconEye, IconPlus, IconMicrophone, IconPlayerStop } from '@tabler/icons-react';
import StatusPill from '../../../components/nurse/StatusPill.jsx';
import {
  getPatientDirectoryEntries,
  createPatientDirectoryEntry,
  updatePatientDirectoryEntry,
  lookupPatientByUsername,
  transcribeAudio,
} from '../../../services/api.js';
import styles from './Patients.module.css';

const COLORS = ['blue', 'violet', 'red'];
const DEFAULT_FORM = {
  username: '',
  firstName: '',
  lastName: '',
  complaint: '',
  admittedAt: '',
  status: 'pending',
  urgent: false,
};

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatTime(admittedAt) {
  if (!admittedAt) return '—';
  const date = new Date(admittedAt);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateTimeLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function mapEntryToRow(entry) {
  const color = COLORS[entry.id % COLORS.length];
  const fullName = `${entry.first_name || ''} ${entry.last_name || ''}`.trim();
  return {
    id: entry.id,
    username: entry.username,
    name: fullName || 'Unknown Patient',
    initials: getInitials(fullName || 'Unknown Patient'),
    color,
    complaint: entry.complaint,
    time: formatTime(entry.admitted_at),
    status: entry.status === 'pending' ? 'transcribing' : entry.status,
    disabledAction: entry.status === 'pending' || entry.status === 'transcribing',
    urgent: entry.urgent,
  };
}

export default function NursePatients() {
  const [rowsData, setRowsData] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [lookupLoading, setLookupLoading] = React.useState(false);
  const [formError, setFormError] = React.useState('');
  const [formValues, setFormValues] = React.useState(DEFAULT_FORM);
  
  // Voice recording state for Complaint
  const [isMicRecording, setIsMicRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  
  const pageSize = 7;
  const autofilledPatientName = `${formValues.firstName} ${formValues.lastName}`.trim();

  async function loadDirectoryEntries() {
    try {
      setLoading(true);
      const response = await getPatientDirectoryEntries();
      setRowsData(response.data.map(mapEntryToRow));
    } catch (error) {
      console.error('Failed to load patient directory entries:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDirectoryEntries();
  }, []);

  // Cleanup recording streams when modal closes
  useEffect(() => {
    return () => {
      cleanupRecording();
    };
  }, []);

  // ===== Voice Recording Handlers =====

  const cleanupRecording = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
    setIsMicRecording(false);
  };

  const startRecording = async () => {
    if (isMicRecording || isTranscribing) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        try {
          setIsMicRecording(false);
          setIsTranscribing(true);

          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const formData = new FormData();
          formData.append('audio', audioBlob, 'complaint.webm');

          const response = await transcribeAudio(formData);
          const transcript = response?.data?.text?.trim();

          if (transcript) {
            setFormValues((prev) => ({
              ...prev,
              complaint: prev.complaint 
                ? `${prev.complaint}\n${transcript}`
                : transcript,
            }));
          }
        } catch (error) {
          setFormError(
            error?.response?.data?.error ||
            'Failed to transcribe complaint. Please try again.'
          );
        } finally {
          setIsTranscribing(false);
          cleanupRecording();
        }
      };

      mediaRecorder.start();
      setIsMicRecording(true);
    } catch (error) {
      setFormError('Unable to access microphone. Please allow microphone permissions and try again.');
      cleanupRecording();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isMicRecording) {
      mediaRecorderRef.current.stop();
    }
  };

  // filter by search
  const sorted = useMemo(() => {
    return rowsData.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  }, [rowsData, search]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pagedRows = sorted.slice((page - 1) * pageSize, page * pageSize);

  async function toggleUrgency(id) {
    const current = rowsData.find((row) => row.id === id);
    if (!current) return;

    const nextUrgent = !current.urgent;
    setRowsData((prev) => prev.map((row) => (row.id === id ? { ...row, urgent: nextUrgent } : row)));

    try {
      await updatePatientDirectoryEntry(id, { urgent: nextUrgent });
    } catch (error) {
      setRowsData((prev) => prev.map((row) => (row.id === id ? { ...row, urgent: current.urgent } : row)));
      console.error('Failed to update urgency:', error);
    }
  }

  function handleOpenAddModal() {
    setFormValues({
      ...DEFAULT_FORM,
      admittedAt: formatDateTimeLocal(new Date()),
    });
    setFormError('');
    setAddModalOpen(true);
  }

  function handleCloseAddModal() {
    if (submitting) return;
    if (isMicRecording) {
      stopRecording();
    }
    cleanupRecording();
    setAddModalOpen(false);
  }

  async function handleUsernameBlur() {
    const username = formValues.username.trim();
    if (!username) return;

    try {
      setLookupLoading(true);
      setFormError('');
      const response = await lookupPatientByUsername(username);
      setFormValues((prev) => ({
        ...prev,
        username: response.data.username || prev.username,
        firstName: response.data.first_name || '',
        lastName: response.data.last_name || '',
      }));
    } catch (error) {
      setFormValues((prev) => ({
        ...prev,
        firstName: '',
        lastName: '',
      }));
      setFormError('Patient username not found.');
      console.error('Failed username lookup:', error);
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleSubmitAddPatient(event) {
    event.preventDefault();
    setFormError('');

    if (!formValues.username.trim()) {
      setFormError('Username is required.');
      return;
    }

    if (!formValues.complaint.trim()) {
      setFormError('Complaint is required.');
      return;
    }

    if (!formValues.admittedAt) {
      setFormError('Admittance time is required.');
      return;
    }

    const admittedDate = new Date(formValues.admittedAt);
    if (Number.isNaN(admittedDate.getTime())) {
      setFormError('Admittance time is invalid.');
      return;
    }

    try {
      setSubmitting(true);
      const response = await createPatientDirectoryEntry({
        patient_username: formValues.username.trim(),
        complaint: formValues.complaint.trim(),
        admitted_at: admittedDate.toISOString(),
        status: formValues.status,
        urgent: formValues.urgent,
      });

      setRowsData((prev) => [mapEntryToRow(response.data), ...prev]);
      setAddModalOpen(false);
      setFormValues(DEFAULT_FORM);
    } catch (error) {
      setFormError('Failed to create patient. Make sure the username exists for a patient user.');
      console.error('Failed to create patient directory entry:', error);
    } finally {
      setSubmitting(false);
    }
  }

  function PatientDirectoryRow({ patient }) {
    return (
      <Table.Tr className={`${styles.tableBodyRow} ${patient.urgent ? styles.urgentRow : ''}`}>
        <Table.Td>
          <Group gap="sm" wrap="nowrap">
            <Box
              w={32}
              h={32}
              className={`${styles.recentInitials} ${styles[
                `recentInitials${patient.color.charAt(0).toUpperCase()}${patient.color.slice(1)}`
              ] || ''}`}
            >
              {patient.initials}
            </Box>
            <Text fw={600} size="sm" truncate>
              {patient.name}
            </Text>
          </Group>
        </Table.Td>

        <Table.Td className={styles.typeCol}>
          <Text c="dimmed" size="sm">
            {patient.complaint}
          </Text>
        </Table.Td>

        <Table.Td className={styles.timeCol}>
          <Text c="dimmed" size="sm">
            {patient.time}
          </Text>
        </Table.Td>

        <Table.Td>
          <StatusPill status={patient.status} />
        </Table.Td>

        <Table.Td>
          <Switch
            size="sm"
            checked={patient.urgent}
            onChange={() => toggleUrgency(patient.id)}
            label={patient.urgent ? 'Urgent' : 'Normal'}
          />
        </Table.Td>

        <Table.Td>
          <Group>
            {patient.disabledAction ? (
              <Button variant="subtle" color="gray" size="xs" disabled>
                Pending
              </Button>
            ) : patient.status === 'review' ? (
              <Button color="blue" size="xs">
                Verify
              </Button>
            ) : (
              <Button variant="subtle" size="xs" leftSection={<IconEye size={16} />}>
                View
              </Button>
            )}
          </Group>
        </Table.Td>
      </Table.Tr>
    );
  }

  const rows = pagedRows.map((p, idx) => (
    <PatientDirectoryRow key={p.id ?? (page-1)*pageSize + idx} patient={p} />
  ));

  return (
    <Box>
      <Modal
        opened={addModalOpen}
        onClose={handleCloseAddModal}
        title="Patient Intake Form"
        className={styles.patientForm}
        centered
      >
        <form onSubmit={handleSubmitAddPatient}>
          <Stack gap="sm">
            <TextInput
              label="Username"
              placeholder="Enter existing patient username"
              required
              value={formValues.username}
              onChange={(e) => {
                const username = e.currentTarget.value;
                setFormValues((prev) => ({
                  ...prev,
                  username,
                  firstName: '',
                  lastName: '',
                }));
              }}
              onBlur={handleUsernameBlur}
              rightSection={lookupLoading ? <Text size="xs">...</Text> : null}
            />

            <Box>
              <Text size="sm" fw={500} mb={4}>
                Patient Name
              </Text>
              <Text size="sm" c={autofilledPatientName ? undefined : 'dimmed'}>
                {lookupLoading
                  ? 'Looking up patient...'
                  : autofilledPatientName || (formValues.username.trim() ? 'Unknown Patient' : 'Enter Username')}
              </Text>
            </Box>

            <Box>
              <Group gap="xs" align="center" mb={4}>
                <Text size="sm" fw={600}>Complaint</Text>
                <Text size="sm" fw={700} c="red">*</Text>
                <ActionIcon
                  size="sm"
                  variant="light"
                  color={isMicRecording ? 'red' : 'blue'}
                  onClick={isMicRecording ? stopRecording : startRecording}
                  disabled={isTranscribing || submitting}
                  aria-label={isMicRecording ? 'Stop recording' : 'Start voice scribe'}
                >
                  {isMicRecording ? <IconPlayerStop size={14} /> : <IconMicrophone size={14} />}
                </ActionIcon>
              </Group>
              <TextInput
                placeholder="Enter complaint"
                value={formValues.complaint}
                onChange={(e) => {
                  const complaint = e.currentTarget.value;
                  setFormValues((prev) => ({ ...prev, complaint }));
                }}
              />
              {(isMicRecording || isTranscribing) && (
                <Text size="xs" c="dimmed" mt={4}>
                  Use microphone for auto-fill, then edit if needed.
                </Text>
              )}
            </Box>

            <TextInput
              label="Admittance Time"
              type="datetime-local"
              required
              value={formValues.admittedAt}
              onChange={(e) => {
                const admittedAt = e.currentTarget.value;
                setFormValues((prev) => ({ ...prev, admittedAt }));
              }}
            />

            <Select
              label="Status"
              value={formValues.status}
              onChange={(value) => setFormValues((prev) => ({ ...prev, status: value || 'pending' }))}
              data={[
                { value: 'pending', label: 'Pending' },
                { value: 'transcribing', label: 'Transcribing' },
                { value: 'review', label: 'Review' },
                { value: 'success', label: 'Success' },
              ]}
            />

            <Switch
              label="Mark as urgent"
              checked={formValues.urgent}
              onChange={(e) => {
                const urgent = e.currentTarget.checked;
                setFormValues((prev) => ({ ...prev, urgent }));
              }}
            />

            {formError && (
              <Text size="sm" c="red">
                {formError}
              </Text>
            )}

            <Group justify="flex-end" mt="xs">
              <Button variant="default" onClick={handleCloseAddModal} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Add Patient
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Button mb="sm" color="blue" leftSection={<IconPlus size={16} />} onClick={handleOpenAddModal}>
        Add Patient
      </Button>
      <Paper withBorder radius="md">
        <Group justify="space-between" px="md" py="sm" sx={{ alignItems: 'center' }}>
          <Title order={3} style={{ flex: '0 0 auto' }}>Patient Directory</Title>
          <TextInput
            placeholder="Search by name..."
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            size="xs"
            sx={{ flex: '1 1 auto' }}
            ml="md"
          />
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
                    Complaint
                  </Text>
                </Table.Th>
                <Table.Th className={`${styles.timeCol} ${styles.centerCol}`}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Time
                  </Text>
                </Table.Th>
                <Table.Th className={styles.centerCol}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Status
                  </Text>
                </Table.Th>
                <Table.Th className={styles.centerCol}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Urgency
                  </Text>
                </Table.Th>
                <Table.Th className={styles.centerCol}>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Action
                  </Text>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>{rows}</Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group py="md" px="md" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <Text size="sm">
            {loading
              ? 'Loading...'
              : `Showing ${sorted.length === 0 ? 0 : (page - 1) * pageSize + 1} to ${Math.min(
                  page * pageSize,
                  sorted.length
                )} of ${sorted.length}`}
          </Text>
          <Group spacing="xs">
            <Button size="xs" disabled={page===1} onClick={()=>setPage(page-1)}>
              Previous
            </Button>
            <Button size="xs" disabled={page===pageCount} onClick={()=>setPage(page+1)}>
              Next
            </Button>
          </Group>
        </Group>
      </Paper>
    </Box>
  );
}
