import '@mantine/core/styles.css';
import "./Dashboard.module.css";
import React, { useEffect, useState } from 'react';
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
  Loader,
  Tabs,
  Card,
  Textarea,
  Modal,
  Alert,
  Badge,
} from '@mantine/core';
import { useNavigate } from 'react-router-dom';

// components
import { PastAppointmentCard } from '../../../components/patient/AppointmentCards';
import { DocumentCard } from '../../../components/patient/DocumentCards';
import { getCurrentUser, getPatientProfileByUserId } from '../../../services/api';
import { checkInPatient, deleteQueueEntry, getQueue } from '../../../services/queueService';

import styles from './Dashboard.module.css';

export default function PatientDashboard() {
  const navigate = useNavigate();

  const [isStatusLoading, setIsStatusLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [patientUserId, setPatientUserId] = useState(null);
  const [hasPatientProfile, setHasPatientProfile] = useState(false);
  const [queueEntries, setQueueEntries] = useState([]);
  const [activeQueueEntry, setActiveQueueEntry] = useState(null);
  const [queuePosition, setQueuePosition] = useState(null);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [reasonError, setReasonError] = useState('');

  const ACTIVE_STATUSES = ['checked_in', 'in_triage', 'pending_assignment', 'assigned', 'in_service', 'awaiting_labs', 'ready_discharge'];

  const formatStatus = (status) => {
    if (!status) return 'Not Checked In';
    return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const getAssignmentText = (entry) => {
    if (!entry) return 'Not checked in yet.';
    if (entry.assigned_doctor_name) {
      return `Assigned to Dr. ${entry.assigned_doctor_name}`;
    }
    if (entry.status === 'pending_assignment') {
      return 'Waiting for nurse to assign a doctor.';
    }
    if (entry.status === 'in_triage') {
      return 'Currently in triage.';
    }
    if (entry.status === 'checked_in') {
      return 'Checked in and waiting for triage.';
    }
    return 'Your visit is being processed.';
  };

  const refreshCheckInState = async (showSpinner = false) => {
    if (showSpinner) {
      setIsStatusLoading(true);
    }

    try {
      setStatusError('');

      const meResponse = await getCurrentUser();
      const userId = meResponse?.data?.user_id;
      setPatientUserId(userId);

      try {
        await getPatientProfileByUserId(userId);
        setHasPatientProfile(true);
      } catch (profileError) {
        if (profileError?.response?.status === 404) {
          setHasPatientProfile(false);
        } else {
          throw profileError;
        }
      }

      const queueResponse = await getQueue();
      const queueList = Array.isArray(queueResponse?.data)
        ? queueResponse.data
        : Array.isArray(queueResponse?.data?.results)
          ? queueResponse.data.results
          : [];

      setQueueEntries(queueList);

      const patientActiveEntry = queueList.find(
        (entry) => entry.patient === userId && ACTIVE_STATUSES.includes(entry.status)
      ) || null;

      setActiveQueueEntry(patientActiveEntry);

      if (patientActiveEntry) {
        const sameStatusEntries = queueList.filter((entry) => entry.status === patientActiveEntry.status);
        const pos = sameStatusEntries.findIndex((entry) => entry.id === patientActiveEntry.id);
        setQueuePosition(pos >= 0 ? pos + 1 : null);
      } else {
        setQueuePosition(null);
      }
    } catch (error) {
      setStatusError(
        error?.response?.data?.detail ||
        'Unable to load your check-in status right now. Please refresh.'
      );
    } finally {
      if (showSpinner) {
        setIsStatusLoading(false);
      }
    }
  };

  useEffect(() => {
    refreshCheckInState(true);

    const intervalId = setInterval(() => {
      refreshCheckInState(false);
    }, 5000);

    return () => clearInterval(intervalId);
  }, []);

  const canCheckIn = hasPatientProfile && !activeQueueEntry;

  const handleOpenCheckInModal = () => {
    setReasonError('');
    setReasonForVisit('');
    setCheckInModalOpen(true);
  };

  const handleConfirmCheckIn = async () => {
    if (!reasonForVisit.trim()) {
      setReasonError('Reason for visit is required.');
      return;
    }

    if (!patientUserId) {
      setReasonError('Unable to identify patient account.');
      return;
    }

    setIsActionLoading(true);
    try {
      const createResponse = await checkInPatient({
        patient: patientUserId,
        chief_complaint: reasonForVisit.trim(),
        priority: 'medium',
      });

      setCheckInModalOpen(false);
      setReasonForVisit('');
      setReasonError('');
      await refreshCheckInState(false);
    } catch (error) {
      setReasonError(
        error?.response?.data?.detail ||
        error?.response?.data?.non_field_errors?.[0] ||
        'Failed to check in. Please try again.'
      );
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCancelVisit = async () => {
    if (!activeQueueEntry?.id) return;

    setIsActionLoading(true);
    try {
      await deleteQueueEntry(activeQueueEntry.id);
      await refreshCheckInState(false);
    } catch (error) {
      setStatusError(
        error?.response?.data?.detail ||
        'Failed to cancel your visit. Please try again.'
      );
    } finally {
      setIsActionLoading(false);
    }
  };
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

  const essentialDocs = [
    {
      title: 'Health Card',
      lines: ['Status: Verified', 'Last updated: Mar 1, 2026'],
      actionText: 'View Document',
    },
    {
      title: 'Insurance Information',
      lines: ['Provider: GreenShield', 'Plan: Standard Care'],
      actionText: 'Update Details',
    },
  ];

  const pastAppointments = [
    {
      title: 'General Checkup',
      date: 'Mar 02, 2026',
      doctor: 'Chen',
      room: '204',
    },
    {
      title: 'Follow-up Visit',
      date: 'Feb 20, 2026',
      doctor: 'Patel',
      room: '109',
    },
  ];

  // ===== Page Sections =======================================================
  function ActionSection() {
    return (
      <Paper p="md" withBorder radius="md">
        <Title order={2}>Actions</Title>

        <Modal
          opened={checkInModalOpen}
          onClose={() => setCheckInModalOpen(false)}
          title="Check In for Today"
          className={styles.checkInForm}
          centered
        >
          <Stack gap="sm">
            <Text size="sm" c="dimmed">
              Please enter your reason for visit to complete check-in.
            </Text>
            <Textarea
              label="Reason for Visit"
              placeholder="e.g., headache, follow-up appointment, chest discomfort"
              value={reasonForVisit}
              onChange={(event) => setReasonForVisit(event.currentTarget.value)}
              minRows={3}
              required
            />
            {reasonError ? (
              <Alert color="red" variant="light">{reasonError}</Alert>
            ) : null}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setCheckInModalOpen(false)} disabled={isActionLoading}>
                Cancel
              </Button>
              <Button onClick={handleConfirmCheckIn} loading={isActionLoading}>
                Confirm Check-In
              </Button>
            </Group>
          </Stack>
        </Modal>

        <SimpleGrid cols={{ base: 1, md: 1 }} mt="sm">
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <Group justify="space-between" mb="xs">
              <Title order={3}>Patient Check-In</Title>
              <Badge color={activeQueueEntry ? 'orange' : 'gray'} variant="light">
                {activeQueueEntry ? formatStatus(activeQueueEntry.status) : 'Not Checked In'}
              </Badge>
            </Group>

            {isStatusLoading ? (
              <Group gap="xs">
                <Loader size="sm" />
                <Text size="sm" c="dimmed">Loading your visit status...</Text>
              </Group>
            ) : (
              <Stack gap="xs">
                {statusError ? (
                  <Alert color="red" variant="light">{statusError}</Alert>
                ) : null}

                <Text size="sm">
                  <strong>Assignment:</strong> {getAssignmentText(activeQueueEntry)}
                </Text>

                {activeQueueEntry ? (
                  <Text size="sm">
                    <strong>Your Queue Position:</strong> {queuePosition || 'Calculating...'}
                  </Text>
                ) : (
                  <Text size="sm">
                    <strong>People Currently in Queue:</strong> {queueEntries.length}
                  </Text>
                )}

                {!hasPatientProfile ? (
                  <Alert color="orange" variant="light">
                    You need to complete your patient profile before check-in is available.
                  </Alert>
                ) : null}

                {activeQueueEntry ? (
                  <Button
                    fullWidth
                    color="red"
                    variant="light"
                    onClick={handleCancelVisit}
                    loading={isActionLoading}
                  >
                    Cancel Visit
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    color="blue"
                    onClick={handleOpenCheckInModal}
                    disabled={!canCheckIn || isActionLoading}
                  >
                    Check-In
                  </Button>
                )}
              </Stack>
            )}
          </Card>
        </SimpleGrid>
      </Paper>
    )
  }

  function TranscribeSection() {
    return (
      <Paper p="md" withBorder radius="md">
        <Title order={2} style={{ paddingLeft: 5, paddingTop: 5 }}> Voice Symptom Note</Title>
        <Card shadow="sm" padding="lg" radius="md">
          <Grid>
            <Grid.Col span={{ base: 12, md: 5 }}> 
              <Text size="sm">Record your current health status</Text>
              <Button 
              fullWidth
              color="blue" 
              size="md"
              variant="gradient"
              gradient={{ from: 'blue', to: 'cyan', deg: 90 }}>
              Describe Your Symptoms
            </Button>
            <Text size="xs" fs="italic" c="dimmed">

              AI will automatically transcribe and structure your notes.
            </Text>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Text size="sm" fs="italic" c="dimmed">
              Transcribed Text (Editable)
            </Text>
            <Textarea
              variant="filled"
              size="lg"
              placeholder="No Text Transcribed."
            />
            <Button variant="transparent" size="compact-sm" c="blue" td="underline" fw={700}>
              Save to Voice Symptom Notes
            </Button>
          </Grid.Col>
        </Grid>
        </Card>
      </Paper>
    )
  }

  function DocumentSection() {
    return (
      <Paper p="md" withBorder radius="md">
        <Grid>
          <Grid.Col span={6}>
            <Title order={2}>Essential Documents</Title>
            <Button variant="transparent" size="compact-sm" c="blue" td="underline" fw={700}>
              View All
            </Button>
            <Stack gap="md">
              {essentialDocs.map((doc, i) => (
                <DocumentCard key={i} doc={doc} />
              ))}
            </Stack>
          </Grid.Col>
          
          <Grid.Col span={6}>
            <Title order={2}>Past Appointments</Title>
            <Button variant="transparent" size="compact-sm" c="blue" td="underline" fw={700}>
              View All
            </Button>

            <Stack gap="md">
              {pastAppointments.map((appt, i) => (
                <PastAppointmentCard key={i} appointment={appt} />
              ))}
            </Stack>
          </Grid.Col>
        </Grid>
      </Paper>
    )
  }

  // ===== Layout composition ======================================================

  return (
    <Box mx="auto" w="100%" px="md">
      <Stack gap="md">
        <ActionSection />
        <TranscribeSection />
        <DocumentSection />
      </Stack>
    </Box>
  );
}