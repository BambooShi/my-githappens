import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Group,
  Paper,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { getDoctorSessionRecord } from '../../../services/api.js';
import PatientProfilePage from '../../patient/Profile/PatientProfile.jsx';

export default function ArchiveSession() {
  const navigate = useNavigate();
  const { queueEntryId } = useParams();
  const location = useLocation();

  const patientName = location.state?.patientName;
  const patientUserId = location.state?.patientUserId;

  const [sessionRecord, setSessionRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSessionRecord = async () => {
      try {
        setLoading(true);
        const response = await getDoctorSessionRecord(queueEntryId);
        setSessionRecord(response.data);
        setError('');
      } catch (err) {
        setError(err?.response?.data?.detail || 'Failed to load session record');
        setSessionRecord(null);
      } finally {
        setLoading(false);
      }
    };

    if (queueEntryId) {
      loadSessionRecord();
    }
  }, [queueEntryId]);

  if (loading) {
    return (
      <Stack gap="md">
        <Text>Loading session details...</Text>
      </Stack>
    );
  }

  if (error) {
    return (
      <Stack gap="md">
        <Text c="red">{error}</Text>
        <Button
          variant="subtle"
          color="blue"
          size="sm"
          px={0}
          leftSection={<IconArrowLeft size={16} />}
          onClick={() => navigate('/doctor/archive')}
        >
          Back to Archive
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <Box>
        <Title size="m">
          Archived Session {queueEntryId}
          {patientName ? ` - ${patientName}` : ''}
        </Title>
      </Box>

      <Group>
        <Button
          variant="subtle"
          color="blue"
          size="sm"
          px={0}
          leftSection={<IconArrowLeft size={16} />}
          onClick={() => navigate('/doctor/archive')}
        >
          Back to Archive
        </Button>
      </Group>

      <Tabs defaultValue="profile" variant="outline" radius="md">
        <Tabs.List>
          <Tabs.Tab value="profile">1. Patient Profile</Tabs.Tab>
          <Tabs.Tab value="finish">2. Session Summary</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="profile" pt="md">
          {patientUserId ? (
            <PatientProfilePage patientIdOverride={patientUserId} />
          ) : (
            <Text c="red">
              Unable to load the patient profile because no patient ID was provided from the queue entry.
            </Text>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="finish" pt="md">
          <Stack gap="md">
            <Text size="sm" c="dimmed">Session summary for archived record.</Text>

            <Paper withBorder radius="md" p="md">
              <Stack gap="md">
                <Title order={4}>Consultation</Title>
                <Divider />

                <Title order={5}>Vital Signs</Title>
                <Group grow>
                  <Box>
                    <Text size="sm" c="dimmed">Blood Pressure</Text>
                    <Text>
                      {sessionRecord?.blood_pressure_systolic && sessionRecord?.blood_pressure_diastolic
                        ? `${sessionRecord.blood_pressure_systolic} / ${sessionRecord.blood_pressure_diastolic} mmHg`
                        : '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Heart Rate</Text>
                    <Text>{sessionRecord?.heart_rate ? `${sessionRecord.heart_rate} bpm` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Respiratory Rate</Text>
                    <Text>{sessionRecord?.respiratory_rate ? `${sessionRecord.respiratory_rate} breaths/min` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Temperature</Text>
                    <Text>{sessionRecord?.temperature_c ? `${sessionRecord.temperature_c} °C` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Oxygen Saturation</Text>
                    <Text>{sessionRecord?.oxygen_saturation ? `${sessionRecord.oxygen_saturation}%` : '—'}</Text>
                  </Box>
                </Group>

                <Divider variant="dashed" />

                <Title order={5}>Physical Exam Findings</Title>
                {[
                  { label: 'General', key: 'physical_exam_general' },
                  { label: 'HEENT', key: 'physical_exam_heent' },
                  { label: 'Cardiovascular', key: 'physical_exam_cardiovascular' },
                  { label: 'Respiratory', key: 'physical_exam_respiratory' },
                  { label: 'Abdomen', key: 'physical_exam_abdomen' },
                  { label: 'Neuro', key: 'physical_exam_neuro' },
                ].map(({ label, key }) => (
                  <Box key={key}>
                    <Text size="sm" c="dimmed">{label}</Text>
                    <Text>{sessionRecord?.[key] || '—'}</Text>
                  </Box>
                ))}

                <Divider variant="dashed" />

                <Title order={5}>Assessment of Patient Capacity</Title>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{sessionRecord?.capacity_assessment || '—'}</Text>

                <Divider variant="dashed" />

                <Title order={5}>Additional Notes</Title>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{sessionRecord?.additional_notes || '—'}</Text>
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="md">
                <Title order={4}>Diagnosis</Title>
                <Divider />
                <Box>
                  <Text size="sm" c="dimmed">Primary Diagnosis</Text>
                  <Text>{sessionRecord?.primary_diagnosis || '—'}</Text>
                </Box>
                <Box>
                  <Text size="sm" c="dimmed">Differential Diagnosis</Text>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>{sessionRecord?.differential_diagnosis || '—'}</Text>
                </Box>
                <Box>
                  <Text size="sm" c="dimmed">Clinical Impression</Text>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>{sessionRecord?.clinical_impression || '—'}</Text>
                </Box>
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="md">
                <Title order={4}>Prescriptions</Title>
                <Divider />
                {(sessionRecord?.prescriptions ?? []).length === 0 ? (
                  <Text c="dimmed">No prescriptions recorded.</Text>
                ) : (
                  (sessionRecord?.prescriptions ?? []).map((rx, index) => (
                    <Paper key={`archive-rx-${index}`} withBorder radius="sm" p="sm">
                      <Stack gap="xs">
                        <Text fw={500}>Prescription {index + 1}</Text>
                        <Group grow>
                          <Box>
                            <Text size="sm" c="dimmed">Medication Name</Text>
                            <Text>{rx.medicationName || '—'}</Text>
                          </Box>
                          <Box>
                            <Text size="sm" c="dimmed">Dosage</Text>
                            <Text>{rx.dosage || '—'}</Text>
                          </Box>
                          <Box>
                            <Text size="sm" c="dimmed">RX Number</Text>
                            <Text>{rx.rxNumber || '—'}</Text>
                          </Box>
                        </Group>
                        {rx.instructions ? (
                          <Box>
                            <Text size="sm" c="dimmed">Instructions</Text>
                            <Text style={{ whiteSpace: 'pre-wrap' }}>{rx.instructions}</Text>
                          </Box>
                        ) : null}
                      </Stack>
                    </Paper>
                  ))
                )}
              </Stack>
            </Paper>

            <Group justify="flex-end">
              <Button
                variant="subtle"
                color="blue"
                onClick={() => navigate('/doctor/archive')}
              >
                Done
              </Button>
            </Group>
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
