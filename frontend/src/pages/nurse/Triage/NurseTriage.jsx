import React, { useEffect, useRef, useState } from 'react';
import {
  ActionIcon,
  Box,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { IconAlertCircle, IconCheck, IconEdit, IconMicrophone, IconPlayerStop } from '@tabler/icons-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { transcribeAudio } from '../../../services/api.js';
import {
  finalizeTriageNote,
  getTriageNote,
  upsertTriageNote,
} from '../../../services/nurseService.js';

const ACUITY_OPTIONS = [
  { value: '1', label: '1 - Critical' },
  { value: '2', label: '2 - Emergent' },
  { value: '3', label: '3 - Urgent' },
  { value: '4', label: '4 - Less Urgent' },
  { value: '5', label: '5 - Non-Urgent' },
];

const initialTriageForm = {
  triage: {
    chiefComplaint: '',
    hpi: '',
    allergies: 'NKDA',
    currentMedications: '',
    additionalNotes: '',
  },
  vitals: {
    temperature: '',
    heartRate: '',
    respiratoryRate: '',
    systolicBp: '',
    diastolicBp: '',
    spo2: '',
  },
  acuityLevel: '',
};

export default function NurseTriage() {
  const navigate = useNavigate();
  const { queueEntryId } = useParams();
  const location = useLocation();

  const patientName = location.state?.patientName;
  const queueChiefComplaint = location.state?.chiefComplaint || '';

  const [triageForm, setTriageForm] = useState(initialTriageForm);
  const [isTriageBusy, setIsTriageBusy] = useState(false);
  const [isTriageFinalized, setIsTriageFinalized] = useState(false);
  const [activeVoiceTarget, setActiveVoiceTarget] = useState('');
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [isVoiceTranscribing, setIsVoiceTranscribing] = useState(false);
  const voiceMediaRecorderRef = useRef(null);
  const voiceAudioChunksRef = useRef([]);
  const voiceStreamRef = useRef(null);

  const [vitalsErrors, setVitalsErrors] = useState({
    temperature: '',
    heartRate: '',
    respiratoryRate: '',
    systolicBp: '',
    diastolicBp: '',
    spo2: '',
  });

  const numericValidationMessage = 'Entry must be numeric.';

  const setVitalsFieldError = (field, message) => {
    setVitalsErrors((prev) => ({
      ...prev,
      [field]: message,
    }));
  };

  const handleNumericKeyDown = (event, field, allowDecimal = false) => {
    const isShortcut = event.metaKey || event.ctrlKey || event.altKey;
    if (isShortcut) {
      return;
    }

    const allowedControlKeys = [
      'Backspace',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Tab',
      'Home',
      'End',
    ];

    if (allowedControlKeys.includes(event.key)) {
      return;
    }

    if (/^\d$/.test(event.key)) {
      setVitalsFieldError(field, '');
      return;
    }

    if (allowDecimal && event.key === '.' && !event.currentTarget.value.includes('.')) {
      setVitalsFieldError(field, '');
      return;
    }

    event.preventDefault();
    setVitalsFieldError(field, numericValidationMessage);
  };

  const handleNumericPaste = (event, field, allowDecimal = false) => {
    const pastedValue = event.clipboardData.getData('text');
    const pattern = allowDecimal ? /^\d*\.?\d*$/ : /^\d+$/;

    if (pattern.test(pastedValue)) {
      setVitalsFieldError(field, '');
      return;
    }

    event.preventDefault();
    setVitalsFieldError(field, numericValidationMessage);
  };

  const updateTriageField = (field, value) => {
    setTriageForm((prev) => ({
      ...prev,
      triage: {
        ...prev.triage,
        [field]: value,
      },
    }));
  };

  const updateVitalField = (field, value) => {
    setTriageForm((prev) => ({
      ...prev,
      vitals: {
        ...prev.vitals,
        [field]: value,
      },
    }));
  };

  const cleanupVoiceRecording = () => {
    if (voiceStreamRef.current) {
      voiceStreamRef.current.getTracks().forEach((track) => track.stop());
      voiceStreamRef.current = null;
    }

    voiceMediaRecorderRef.current = null;
    voiceAudioChunksRef.current = [];
    setIsVoiceRecording(false);
  };

  const applyTranscriptToTarget = (target, transcript) => {
    if (!target || !transcript) {
      return;
    }

    if (target.startsWith('triage.')) {
      const field = target.replace('triage.', '');
      const previous = triageForm?.triage?.[field] ?? '';
      updateTriageField(field, previous ? `${previous}\n${transcript}` : transcript);
    }
  };

  const startVoiceRecording = async (target) => {
    if (!target || isVoiceTranscribing) {
      return;
    }

    if (isVoiceRecording && activeVoiceTarget && activeVoiceTarget !== target) {
      return;
    }

    try {
      setActiveVoiceTarget(target);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      voiceAudioChunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream);
      voiceMediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          voiceAudioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        try {
          setIsVoiceRecording(false);
          setIsVoiceTranscribing(true);

          const audioBlob = new Blob(voiceAudioChunksRef.current, { type: 'audio/webm' });
          const formData = new FormData();
          formData.append('audio', audioBlob, 'nurse-triage-field.webm');

          const response = await transcribeAudio(formData);
          const transcript = response?.data?.text?.trim();

          if (transcript) {
            applyTranscriptToTarget(target, transcript);
          }
        } catch (error) {
          notifications.show({
            title: 'Transcription Error',
            message: error?.response?.data?.error || error?.response?.data?.detail || 'Failed to transcribe recording. Please try again.',
            color: 'red',
            icon: <IconAlertCircle size={16} />,
          });
        } finally {
          setIsVoiceTranscribing(false);
          cleanupVoiceRecording();
        }
      };

      mediaRecorder.start();
      setIsVoiceRecording(true);
    } catch (error) {
      notifications.show({
        title: 'Microphone Error',
        message: 'Unable to access microphone. Please allow microphone permissions and try again.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
      cleanupVoiceRecording();
    }
  };

  const stopVoiceRecording = () => {
    if (voiceMediaRecorderRef.current && isVoiceRecording) {
      voiceMediaRecorderRef.current.stop();
    }
  };

  const renderVoiceLabel = (label, target) => {
    const isTargetRecording = isVoiceRecording && activeVoiceTarget === target;

    return (
      <Group gap="xs" align="center">
        <Text size="sm" fw={500}>{label}</Text>
        <ActionIcon
          size="sm"
          variant="light"
          color={isTargetRecording ? 'red' : 'blue'}
          onClick={() => (isTargetRecording ? stopVoiceRecording() : startVoiceRecording(target))}
          disabled={isTriageBusy || isTriageFinalized || isVoiceTranscribing || (isVoiceRecording && activeVoiceTarget !== target)}
          aria-label={isTargetRecording ? `Stop recording for ${label}` : `Start voice scribe for ${label}`}
        >
          {isTargetRecording ? <IconPlayerStop size={14} /> : <IconMicrophone size={14} />}
        </ActionIcon>
      </Group>
    );
  };

  useEffect(() => {
    let isMounted = true;

    const loadTriageRecord = async () => {
      if (!queueEntryId) {
        return;
      }

      setIsTriageBusy(true);
      try {
        const response = await getTriageNote(queueEntryId);
        if (!isMounted) {
          return;
        }

        const triage = response.data?.triage ?? {};
        const vitals = response.data?.vitals ?? {};

        setTriageForm({
          triage: {
            chiefComplaint: triage.chiefComplaint ?? '',
            hpi: triage.hpi ?? '',
            allergies: triage.allergies ?? 'NKDA',
            currentMedications: triage.currentMedications ?? '',
            additionalNotes: triage.additionalNotes ?? '',
          },
          vitals: {
            temperature: vitals.temperature ?? '',
            heartRate: vitals.heartRate ?? '',
            respiratoryRate: vitals.respiratoryRate ?? '',
            systolicBp: vitals.systolicBp ?? '',
            diastolicBp: vitals.diastolicBp ?? '',
            spo2: vitals.spo2 ?? '',
          },
          acuityLevel: response.data?.acuityLevel ? String(response.data.acuityLevel) : '',
        });

        setIsTriageFinalized(Boolean(response.data?.isFinalized));
      } catch (error) {
        if (error?.response?.status !== 404 && isMounted) {
          notifications.show({
            title: 'Load Error',
            message: 'Failed to load saved triage data.',
            color: 'red',
            icon: <IconAlertCircle size={16} />,
          });
        }
      } finally {
        if (isMounted) {
          setIsTriageBusy(false);
        }
      }
    };

    loadTriageRecord();

    return () => {
      isMounted = false;
    };
  }, [queueEntryId]);

  useEffect(() => () => {
    cleanupVoiceRecording();
  }, []);

  const buildTriagePayload = () => ({
    triage: triageForm.triage,
    vitals: triageForm.vitals,
    acuityLevel: triageForm.acuityLevel ? Number(triageForm.acuityLevel) : null,
  });

  const validateAcuityLevel = (actionLabel) => {
    if (triageForm.acuityLevel) {
      return true;
    }

    notifications.show({
      title: 'Missing Required Field',
      message: `Please select an ESI Acuity Level before you ${actionLabel}.`,
      color: 'red',
      icon: <IconAlertCircle size={16} />,
    });
    return false;
  };

  const saveTriageRecord = async () => {
    if (!queueEntryId) {
      return;
    }

    if (!validateAcuityLevel('save triage')) {
      return;
    }

    setIsTriageBusy(true);
    try {
      const response = await upsertTriageNote(queueEntryId, buildTriagePayload());
      setIsTriageFinalized(Boolean(response.data?.isFinalized));
      notifications.show({
        title: 'Saved',
        message: 'Triage saved successfully.',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
    } catch (error) {
      notifications.show({
        title: 'Save Failed',
        message: error?.response?.data?.detail || 'Unable to save triage note.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      setIsTriageBusy(false);
    }
  };

  const completeTriage = async () => {
    if (!queueEntryId) {
      return;
    }

    if (!validateAcuityLevel('complete triage')) {
      return;
    }

    setIsTriageBusy(true);
    try {
      await upsertTriageNote(queueEntryId, buildTriagePayload());
      const finalizeResponse = await finalizeTriageNote(queueEntryId);
      setIsTriageFinalized(Boolean(finalizeResponse.data?.isFinalized));
      notifications.show({
        title: 'Triage Complete',
        message: 'Triage completed successfully.',
        color: 'green',
        icon: <IconCheck size={16} />,
      });
      navigate('/nurse/daily-queue', {
        state: {
          focusQueueEntryId: Number(queueEntryId),
        },
      });
    } catch (error) {
      notifications.show({
        title: 'Triage Failed',
        message: error?.response?.data?.detail || 'Unable to complete triage.',
        color: 'red',
        icon: <IconAlertCircle size={16} />,
      });
    } finally {
      setIsTriageBusy(false);
    }
  };

  return (
    <Stack gap="md">
      <Box>
        <Title size="m">
          Triage for Queue Entry {queueEntryId}
          {patientName ? ` - ${patientName}` : ''}
        </Title>
      </Box>

      <Group>
        <Button
          variant="subtle"
          color="blue"
          size="sm"
          px={0}
          onClick={() => navigate('/nurse/daily-queue')}
        >
          {'< Back to Daily Queue'}
        </Button>
      </Group>

      <Tabs defaultValue="triage" variant="outline" radius="md">
        <Tabs.List>
          <Tabs.Tab value="triage">1. Triage</Tabs.Tab>
          <Tabs.Tab value="review">2. Review & Complete</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="triage" pt="md">
          <Stack gap="md">
            {(isVoiceRecording || isVoiceTranscribing) ? (
              <Text size="xs" c="dimmed">
                Use microphone for auto-fill, then edit if needed.
              </Text>
            ) : null}
            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Triage Summary</Title>
                <Textarea
                  label={renderVoiceLabel('Chief Complaint', 'triage.chiefComplaint')}
                  placeholder="e.g., Sharp chest pain for 2 hours"
                  value={triageForm.triage.chiefComplaint}
                  onChange={(event) => updateTriageField('chiefComplaint', event.currentTarget.value)}
                  autosize
                  minRows={2}
                />
                <Textarea
                  label={renderVoiceLabel('History of Present Illness', 'triage.hpi')}
                  placeholder="Describe how symptoms started, evolved, and any aggravating or relieving factors"
                  value={triageForm.triage.hpi}
                  onChange={(event) => updateTriageField('hpi', event.currentTarget.value)}
                  autosize
                  minRows={4}
                />
                <TextInput
                  label={renderVoiceLabel('Allergies', 'triage.allergies')}
                  placeholder="NKDA or list known allergies"
                  value={triageForm.triage.allergies}
                  onChange={(event) => updateTriageField('allergies', event.currentTarget.value)}
                />
                <Textarea
                  label={renderVoiceLabel('Current Medications', 'triage.currentMedications')}
                  placeholder="List active medications or scan pill bottles via OCR workflow"
                  value={triageForm.triage.currentMedications}
                  onChange={(event) => updateTriageField('currentMedications', event.currentTarget.value)}
                  autosize
                  minRows={3}
                />
                <Textarea
                  label={renderVoiceLabel('Additional Notes', 'triage.additionalNotes')}
                  placeholder="Any other nursing observations or context"
                  value={triageForm.triage.additionalNotes}
                  onChange={(event) => updateTriageField('additionalNotes', event.currentTarget.value)}
                  autosize
                  minRows={3}
                />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Vital Signs</Title>
                <Group grow>
                  <NumberInput
                    label="Blood Pressure (Systolic)"
                    placeholder="__"
                    value={triageForm.vitals.systolicBp}
                    error={vitalsErrors.systolicBp}
                    onChange={(value) => updateVitalField('systolicBp', value)}
                    onKeyDown={(event) => handleNumericKeyDown(event, 'systolicBp')}
                    onPaste={(event) => handleNumericPaste(event, 'systolicBp')}
                    min={50}
                    max={260}
                    allowDecimal={false}
                  />
                  <NumberInput
                    label="Blood Pressure (Diastolic)"
                    placeholder="__"
                    value={triageForm.vitals.diastolicBp}
                    error={vitalsErrors.diastolicBp}
                    onChange={(value) => updateVitalField('diastolicBp', value)}
                    onKeyDown={(event) => handleNumericKeyDown(event, 'diastolicBp')}
                    onPaste={(event) => handleNumericPaste(event, 'diastolicBp')}
                    min={30}
                    max={180}
                    allowDecimal={false}
                  />
                </Group>
                <Text size="sm" c="dimmed">
                  Blood pressure format: __ / __ mmHg
                </Text>
                <NumberInput
                  label="Heart Rate"
                  placeholder="__ bpm"
                  value={triageForm.vitals.heartRate}
                  error={vitalsErrors.heartRate}
                  onChange={(value) => updateVitalField('heartRate', value)}
                  onKeyDown={(event) => handleNumericKeyDown(event, 'heartRate')}
                  onPaste={(event) => handleNumericPaste(event, 'heartRate')}
                  min={20}
                  max={240}
                  allowDecimal={false}
                  suffix=" bpm"
                />
                <NumberInput
                  label="Respiratory Rate"
                  placeholder="__ breaths/min"
                  value={triageForm.vitals.respiratoryRate}
                  error={vitalsErrors.respiratoryRate}
                  onChange={(value) => updateVitalField('respiratoryRate', value)}
                  onKeyDown={(event) => handleNumericKeyDown(event, 'respiratoryRate')}
                  onPaste={(event) => handleNumericPaste(event, 'respiratoryRate')}
                  min={6}
                  max={60}
                  allowDecimal={false}
                  suffix=" breaths/min"
                />
                <NumberInput
                  label="Temperature"
                  placeholder="__.C"
                  value={triageForm.vitals.temperature}
                  error={vitalsErrors.temperature}
                  onChange={(value) => updateVitalField('temperature', value)}
                  onKeyDown={(event) => handleNumericKeyDown(event, 'temperature', true)}
                  onPaste={(event) => handleNumericPaste(event, 'temperature', true)}
                  min={30}
                  max={45}
                  decimalScale={1}
                  fixedDecimalScale
                  suffix=" C"
                />
                <NumberInput
                  label="Oxygen Saturation"
                  placeholder="__ %"
                  value={triageForm.vitals.spo2}
                  error={vitalsErrors.spo2}
                  onChange={(value) => updateVitalField('spo2', value)}
                  onKeyDown={(event) => handleNumericKeyDown(event, 'spo2')}
                  onPaste={(event) => handleNumericPaste(event, 'spo2')}
                  min={0}
                  max={100}
                  allowDecimal={false}
                  suffix=" %"
                />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Acuity</Title>
                <Select
                  label="ESI Acuity Level"
                  placeholder="Select acuity level"
                  data={ACUITY_OPTIONS}
                  value={triageForm.acuityLevel}
                  onChange={(value) => {
                    setTriageForm((prev) => ({ ...prev, acuityLevel: value || '' }));
                  }}
                  withAsterisk
                  allowDeselect={false}
                />
                <Text size="sm" c="dimmed">
                  Completing triage will map this acuity level to the queue priority automatically.
                </Text>
              </Stack>
            </Paper>
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="review" pt="md">
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              Review the triage note below before marking it complete.
            </Text>
            {isTriageFinalized ? (
              <Text c="green" size="sm" fw={500}>This triage note has been finalized.</Text>
            ) : null}

            <Paper withBorder radius="md" p="md">
              <Stack gap="md">
                <Title order={4}>Triage Summary</Title>
                <Divider />
                <Box>
                  <Text size="sm" c="dimmed">Chief Complaint</Text>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>{triageForm.triage.chiefComplaint || '—'}</Text>
                </Box>
                <Box>
                  <Text size="sm" c="dimmed">History of Present Illness</Text>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>{triageForm.triage.hpi || '—'}</Text>
                </Box>
                <Box>
                  <Text size="sm" c="dimmed">Allergies</Text>
                  <Text>{triageForm.triage.allergies || '—'}</Text>
                </Box>
                <Box>
                  <Text size="sm" c="dimmed">Current Medications</Text>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>{triageForm.triage.currentMedications || '—'}</Text>
                </Box>
                <Box>
                  <Text size="sm" c="dimmed">Additional Notes</Text>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>{triageForm.triage.additionalNotes || '—'}</Text>
                </Box>
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="md">
                <Title order={4}>Vital Signs</Title>
                <Divider />
                <Group grow>
                  <Box>
                    <Text size="sm" c="dimmed">Blood Pressure</Text>
                    <Text>
                      {triageForm.vitals.systolicBp && triageForm.vitals.diastolicBp
                        ? `${triageForm.vitals.systolicBp} / ${triageForm.vitals.diastolicBp} mmHg`
                        : '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Heart Rate</Text>
                    <Text>{triageForm.vitals.heartRate ? `${triageForm.vitals.heartRate} bpm` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Respiratory Rate</Text>
                    <Text>{triageForm.vitals.respiratoryRate ? `${triageForm.vitals.respiratoryRate} breaths/min` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Temperature</Text>
                    <Text>{triageForm.vitals.temperature ? `${triageForm.vitals.temperature} °C` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Oxygen Saturation</Text>
                    <Text>{triageForm.vitals.spo2 ? `${triageForm.vitals.spo2}%` : '—'}</Text>
                  </Box>
                </Group>
                <Box>
                  <Text size="sm" c="dimmed">ESI Acuity Level</Text>
                  <Text>{ACUITY_OPTIONS.find((option) => option.value === triageForm.acuityLevel)?.label || '—'}</Text>
                </Box>
              </Stack>
            </Paper>

            <Group justify="flex-end">
              <Button
                color="blue"
                size="md"
                leftSection={<IconEdit size={16} />}
                loading={isTriageBusy}
                onClick={saveTriageRecord}
              >
                Save Triage
              </Button>
              <Button
                color="green"
                size="md"
                leftSection={<IconCheck size={16} />}
                loading={isTriageBusy}
                disabled={isTriageFinalized}
                onClick={completeTriage}
              >
                Complete Triage
              </Button>
            </Group>
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
