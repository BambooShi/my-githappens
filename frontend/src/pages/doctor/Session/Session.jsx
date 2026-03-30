import React, { useEffect, useRef, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  Stack,
  Tabs,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { IconCheck, IconEdit, IconMicrophone, IconPlayerStop, IconTrash } from '@tabler/icons-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  finalizeDoctorSessionRecord,
  getDoctorSessionRecord,
  transcribeAudio,
  upsertDoctorSessionRecord,
} from '../../../services/api.js';
import { getTriageNote } from '../../../services/nurseService.js';
import PatientProfilePage from '../../patient/Profile/PatientProfile.jsx';

export default function DoctorSession() {
  const navigate = useNavigate();
  const { queueEntryId } = useParams();
  const location = useLocation();

  const patientName = location.state?.patientName;
  const patientUserId = location.state?.patientUserId;

  const initialConsultationForm = {
    vitals: {
      bloodPressureSystolic: '',
      bloodPressureDiastolic: '',
      heartRate: '',
      respiratoryRate: '',
      temperature: '',
      oxygenSaturation: '',
    },
    physicalExam: {
      general: '',
      heent: '',
      cardiovascular: '',
      respiratory: '',
      abdomen: '',
      neuro: '',
    },
    capacity: {
      assessment: '',
    },
    additionalNotes: '',
  };

  const [consultationForm, setConsultationForm] = useState(initialConsultationForm);

  const initialDiagnoseForm = {
    primaryDiagnosis: '',
    differentialDiagnosis: '',
    clinicalImpression: '',
    prescriptions: [],
  };

  const [diagnoseForm, setDiagnoseForm] = useState(initialDiagnoseForm);
  const [isSessionBusy, setIsSessionBusy] = useState(false);
  const [isSessionFinalized, setIsSessionFinalized] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [sessionStatusMessage, setSessionStatusMessage] = useState('');
  const [nurseTriageNote, setNurseTriageNote] = useState(null);
  const [isTriageNoteLoading, setIsTriageNoteLoading] = useState(false);
  const [triageNoteError, setTriageNoteError] = useState('');
  const [activeVoiceTarget, setActiveVoiceTarget] = useState('');
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [isVoiceTranscribing, setIsVoiceTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState('');

  const voiceMediaRecorderRef = useRef(null);
  const voiceAudioChunksRef = useRef([]);
  const voiceStreamRef = useRef(null);

  const [vitalsErrors, setVitalsErrors] = useState({
    bloodPressureSystolic: '',
    bloodPressureDiastolic: '',
    heartRate: '',
    respiratoryRate: '',
    temperature: '',
    oxygenSaturation: '',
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

  const updatePhysicalExamField = (field, value) => {
    setConsultationForm((prev) => ({
      ...prev,
      physicalExam: {
        ...(prev?.physicalExam ?? {}),
        [field]: value,
      },
    }));
  };

  const updateCapacityAssessment = (value) => {
    setConsultationForm((prev) => ({
      ...prev,
      capacity: {
        ...(prev?.capacity ?? {}),
        assessment: value,
      },
    }));
  };

  const updateAdditionalNotes = (value) => {
    setConsultationForm((prev) => ({
      ...initialConsultationForm,
      ...(prev ?? {}),
      additionalNotes: value,
    }));
  };

  const updateDiagnoseField = (field, value) => {
    setDiagnoseForm((prev) => ({
      ...initialDiagnoseForm,
      ...(prev ?? {}),
      [field]: value,
    }));
  };

  const addPrescriptionEntry = () => {
    setDiagnoseForm((prev) => ({
      ...initialDiagnoseForm,
      ...(prev ?? {}),
      prescriptions: [
        ...((prev ?? {}).prescriptions ?? []),
        {
          medicationName: '',
          dosage: '',
          rxNumber: '',
          instructions: '',
        },
      ],
    }));
  };

  const updatePrescriptionField = (index, field, value) => {
    setDiagnoseForm((prev) => {
      const currentPrescriptions = [...((prev ?? {}).prescriptions ?? [])];
      const existingEntry = currentPrescriptions[index] ?? {
        medicationName: '',
        dosage: '',
        rxNumber: '',
        instructions: '',
      };

      currentPrescriptions[index] = {
        ...existingEntry,
        [field]: value,
      };

      return {
        ...initialDiagnoseForm,
        ...(prev ?? {}),
        prescriptions: currentPrescriptions,
      };
    });
  };

  const removePrescriptionEntry = (indexToRemove) => {
    setDiagnoseForm((prev) => {
      const currentPrescriptions = [...((prev ?? {}).prescriptions ?? [])];
      const nextPrescriptions = currentPrescriptions.filter((_, index) => index !== indexToRemove);

      return {
        ...initialDiagnoseForm,
        ...(prev ?? {}),
        prescriptions: nextPrescriptions,
      };
    });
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

    if (target.startsWith('physicalExam.')) {
      const field = target.replace('physicalExam.', '');
      const previous = consultationForm?.physicalExam?.[field] ?? '';
      updatePhysicalExamField(field, previous ? `${previous}\n${transcript}` : transcript);
      return;
    }

    if (target === 'capacity.assessment') {
      const previous = consultationForm?.capacity?.assessment ?? '';
      updateCapacityAssessment(previous ? `${previous}\n${transcript}` : transcript);
      return;
    }

    if (target === 'consultation.additionalNotes') {
      const previous = consultationForm?.additionalNotes ?? '';
      updateAdditionalNotes(previous ? `${previous}\n${transcript}` : transcript);
      return;
    }

    if (target.startsWith('diagnosis.')) {
      const field = target.replace('diagnosis.', '');
      const previous = diagnoseForm?.[field] ?? '';
      updateDiagnoseField(field, previous ? `${previous}\n${transcript}` : transcript);
      return;
    }

    if (target.startsWith('prescription.')) {
      const [, indexString, field] = target.split('.');
      const index = Number(indexString);
      const previous = diagnoseForm?.prescriptions?.[index]?.[field] ?? '';
      const separator = field === 'instructions' ? '\n' : ' ';
      updatePrescriptionField(index, field, previous ? `${previous}${separator}${transcript}` : transcript);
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
      setVoiceError('');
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
          formData.append('audio', audioBlob, 'doctor-session-field.webm');

          const response = await transcribeAudio(formData);
          const transcript = response?.data?.text?.trim();

          if (transcript) {
            applyTranscriptToTarget(target, transcript);
          }
        } catch (error) {
          setVoiceError(
            error?.response?.data?.error
            || error?.response?.data?.detail
            || 'Failed to transcribe recording. Please try again.'
          );
        } finally {
          setIsVoiceTranscribing(false);
          cleanupVoiceRecording();
        }
      };

      mediaRecorder.start();
      setIsVoiceRecording(true);
    } catch (error) {
      setVoiceError('Unable to access microphone. Please allow microphone permissions and try again.');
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
          disabled={isSessionBusy || isSessionFinalized || isVoiceTranscribing || (isVoiceRecording && activeVoiceTarget !== target)}
          aria-label={isTargetRecording ? `Stop recording for ${label}` : `Start voice scribe for ${label}`}
        >
          {isTargetRecording ? <IconPlayerStop size={14} /> : <IconMicrophone size={14} />}
        </ActionIcon>
      </Group>
    );
  };

  useEffect(() => {
    let isMounted = true;

    const loadSessionRecord = async () => {
      if (!queueEntryId) {
        return;
      }

      setIsSessionBusy(true);
      setSessionError('');

      try {
        const response = await getDoctorSessionRecord(queueEntryId);
        if (!isMounted) {
          return;
        }

        const consultation = response.data?.consultation ?? {};
        const diagnosis = response.data?.diagnosis ?? {};

        setConsultationForm((prev) => ({
          ...initialConsultationForm,
          ...(prev ?? {}),
          ...consultation,
          vitals: {
            ...initialConsultationForm.vitals,
            ...((prev ?? {}).vitals ?? {}),
            ...(consultation.vitals ?? {}),
          },
          physicalExam: {
            ...initialConsultationForm.physicalExam,
            ...((prev ?? {}).physicalExam ?? {}),
            ...(consultation.physicalExam ?? {}),
          },
          capacity: {
            ...initialConsultationForm.capacity,
            ...((prev ?? {}).capacity ?? {}),
            ...(consultation.capacity ?? {}),
          },
          additionalNotes: consultation.additionalNotes ?? ((prev ?? {}).additionalNotes ?? ''),
        }));

        setDiagnoseForm((prev) => ({
          ...initialDiagnoseForm,
          ...(prev ?? {}),
          ...diagnosis,
          prescriptions: response.data?.prescriptions ?? (prev ?? {}).prescriptions ?? [],
        }));

        setIsSessionFinalized(Boolean(response.data?.isFinalized));
      } catch (error) {
        if (error?.response?.status !== 404 && isMounted) {
          setSessionError('Failed to load saved session data.');
        }
      } finally {
        if (isMounted) {
          setIsSessionBusy(false);
        }
      }
    };

    loadSessionRecord();

    return () => {
      isMounted = false;
    };
  }, [queueEntryId]);

  useEffect(() => {
    let isMounted = true;

    const loadNurseTriageNote = async () => {
      if (!queueEntryId) {
        return;
      }

      setIsTriageNoteLoading(true);
      setTriageNoteError('');

      try {
        const response = await getTriageNote(queueEntryId);
        if (!isMounted) {
          return;
        }
        setNurseTriageNote(response.data ?? null);
      } catch (error) {
        if (!isMounted) {
          return;
        }
        if (error?.response?.status === 404) {
          setNurseTriageNote(null);
          return;
        }
        setTriageNoteError('Failed to load nurse triage note.');
      } finally {
        if (isMounted) {
          setIsTriageNoteLoading(false);
        }
      }
    };

    loadNurseTriageNote();

    return () => {
      isMounted = false;
    };
  }, [queueEntryId]);

  useEffect(() => {
    return () => {
      cleanupVoiceRecording();
    };
  }, []);

  const buildSessionPayload = () => ({
    consultation: consultationForm,
    diagnosis: {
      primaryDiagnosis: diagnoseForm.primaryDiagnosis,
      differentialDiagnosis: diagnoseForm.differentialDiagnosis,
      clinicalImpression: diagnoseForm.clinicalImpression,
    },
    prescriptions: diagnoseForm.prescriptions,
  });

  const saveSessionRecord = async () => {
    if (!queueEntryId) {
      return;
    }

    setIsSessionBusy(true);
    setSessionError('');
    setSessionStatusMessage('');

    try {
      const response = await upsertDoctorSessionRecord(queueEntryId, buildSessionPayload());
      setIsSessionFinalized(Boolean(response.data?.isFinalized));
      setSessionStatusMessage('Session saved successfully.');
    } catch (error) {
      setSessionError(error?.response?.data?.detail || 'Unable to save session.');
    } finally {
      setIsSessionBusy(false);
    }
  };

  const finalizeAndDischarge = async () => {
    if (!queueEntryId) {
      return;
    }

    setIsSessionBusy(true);
    setSessionError('');
    setSessionStatusMessage('');

    try {
      await upsertDoctorSessionRecord(queueEntryId, buildSessionPayload());
      const finalizeResponse = await finalizeDoctorSessionRecord(queueEntryId);
      setIsSessionFinalized(Boolean(finalizeResponse.data?.isFinalized));
      setSessionStatusMessage('Session finalized and marked ready for discharge.');
      navigate('/doctor/daily-queue', {
        state: {
          dischargeSuccessMessage: 'Patient Discharged Successfully.',
        },
      });
    } catch (error) {
      setSessionError(error?.response?.data?.detail || 'Unable to finalize and discharge this session.');
    } finally {
      setIsSessionBusy(false);
    }
  };

  return (
    <Stack gap="md">

      <Box>
        <Title size="m">
          Queue Entry {queueEntryId}
          {patientName ? ` - ${patientName}` : ''}
        </Title>
      </Box>

      <Group>
        <Button
          variant="subtle"
          color="blue"
          size="sm"
          px={0}
          onClick={() => navigate('/doctor/daily-queue')}
        >
          {'< Back to Daily Queue'}
        </Button>
      </Group>

      <Tabs defaultValue="profile" variant="outline" radius="md">
        <Tabs.List>
          <Tabs.Tab value="profile">1. Profile</Tabs.Tab>
          <Tabs.Tab value="triage">2. Nurse Triage</Tabs.Tab>
          <Tabs.Tab value="consultation">3. Consultation</Tabs.Tab>
          <Tabs.Tab value="diagnose">4. Diagnose &amp; Prescribe</Tabs.Tab>
          <Tabs.Tab value="finish">5. Finish Session</Tabs.Tab>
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

        <Tabs.Panel value="triage" pt="md">
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              Read-only nurse triage information captured before doctor assignment.
            </Text>

            {isTriageNoteLoading ? (
              <Text size="sm" c="dimmed">Loading nurse triage note...</Text>
            ) : null}

            {triageNoteError ? (
              <Text c="red" size="sm">{triageNoteError}</Text>
            ) : null}

            {!isTriageNoteLoading && !triageNoteError && !nurseTriageNote ? (
              <Text size="sm" c="dimmed">No nurse triage note available for this queue entry yet.</Text>
            ) : null}

            {!isTriageNoteLoading && !triageNoteError && nurseTriageNote ? (
              <>
                <Paper withBorder radius="md" p="md">
                  <Stack gap="sm">
                    <Title order={4}>Triage Notes</Title>
                    <Divider />
                    <Box>
                      <Text size="sm" c="dimmed">Chief Complaint</Text>
                      <Text style={{ whiteSpace: 'pre-wrap' }}>{nurseTriageNote?.triage?.chiefComplaint || '—'}</Text>
                    </Box>
                    <Box>
                      <Text size="sm" c="dimmed">History of Present Illness</Text>
                      <Text style={{ whiteSpace: 'pre-wrap' }}>{nurseTriageNote?.triage?.hpi || '—'}</Text>
                    </Box>
                    <Box>
                      <Text size="sm" c="dimmed">Allergies</Text>
                      <Text style={{ whiteSpace: 'pre-wrap' }}>{nurseTriageNote?.triage?.allergies || '—'}</Text>
                    </Box>
                    <Box>
                      <Text size="sm" c="dimmed">Current Medications</Text>
                      <Text style={{ whiteSpace: 'pre-wrap' }}>{nurseTriageNote?.triage?.currentMedications || '—'}</Text>
                    </Box>
                    <Box>
                      <Text size="sm" c="dimmed">Additional Notes</Text>
                      <Text style={{ whiteSpace: 'pre-wrap' }}>{nurseTriageNote?.triage?.additionalNotes || '—'}</Text>
                    </Box>
                  </Stack>
                </Paper>

                <Paper withBorder radius="md" p="md">
                  <Stack gap="sm">
                    <Title order={4}>Initial Vitals and Acuity</Title>
                    <Divider />
                    <Group grow>
                      <Box>
                        <Text size="sm" c="dimmed">Temperature</Text>
                        <Text>{nurseTriageNote?.vitals?.temperature ?? '—'}</Text>
                      </Box>
                      <Box>
                        <Text size="sm" c="dimmed">Heart Rate</Text>
                        <Text>{nurseTriageNote?.vitals?.heartRate ?? '—'}</Text>
                      </Box>
                    </Group>
                    <Group grow>
                      <Box>
                        <Text size="sm" c="dimmed">Respiratory Rate</Text>
                        <Text>{nurseTriageNote?.vitals?.respiratoryRate ?? '—'}</Text>
                      </Box>
                      <Box>
                        <Text size="sm" c="dimmed">SpO2</Text>
                        <Text>{nurseTriageNote?.vitals?.spo2 ?? '—'}</Text>
                      </Box>
                    </Group>
                    <Group grow>
                      <Box>
                        <Text size="sm" c="dimmed">Blood Pressure (Systolic)</Text>
                        <Text>{nurseTriageNote?.vitals?.systolicBp ?? '—'}</Text>
                      </Box>
                      <Box>
                        <Text size="sm" c="dimmed">Blood Pressure (Diastolic)</Text>
                        <Text>{nurseTriageNote?.vitals?.diastolicBp ?? '—'}</Text>
                      </Box>
                    </Group>
                    <Group grow>
                      <Box>
                        <Text size="sm" c="dimmed">ESI Acuity</Text>
                        <Text>{nurseTriageNote?.acuityLevel ?? '—'}</Text>
                      </Box>
                    </Group>
                  </Stack>
                </Paper>
              </>
            ) : null}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="consultation" pt="md">
          <Stack gap="md">
            {(isVoiceRecording || isVoiceTranscribing) ? (
              <Text size="xs" c="dimmed">
                Use microphone for auto-fill, then edit if needed.
              </Text>
            ) : null}
            {voiceError ? (
              <Alert color="red" variant="light">{voiceError}</Alert>
            ) : null}

            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Vital Signs</Title>
                <Group grow>
                  <NumberInput
                    label="Blood Pressure (Systolic)"
                    placeholder="__"
                    value={consultationForm.vitals.bloodPressureSystolic}
                    error={vitalsErrors.bloodPressureSystolic}
                    onChange={(value) =>
                      setConsultationForm((prev) => ({
                        ...prev,
                        vitals: {
                          ...prev.vitals,
                          bloodPressureSystolic: value,
                        },
                      }))
                    }
                    onKeyDown={(event) => handleNumericKeyDown(event, 'bloodPressureSystolic')}
                    onPaste={(event) => handleNumericPaste(event, 'bloodPressureSystolic')}
                    min={50}
                    max={260}
                    allowDecimal={false}
                  />
                  <NumberInput
                    label="Blood Pressure (Diastolic)"
                    placeholder="__"
                    value={consultationForm.vitals.bloodPressureDiastolic}
                    error={vitalsErrors.bloodPressureDiastolic}
                    onChange={(value) =>
                      setConsultationForm((prev) => ({
                        ...prev,
                        vitals: {
                          ...prev.vitals,
                          bloodPressureDiastolic: value,
                        },
                      }))
                    }
                    onKeyDown={(event) => handleNumericKeyDown(event, 'bloodPressureDiastolic')}
                    onPaste={(event) => handleNumericPaste(event, 'bloodPressureDiastolic')}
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
                  value={consultationForm.vitals.heartRate}
                  error={vitalsErrors.heartRate}
                  onChange={(value) =>
                    setConsultationForm((prev) => ({
                      ...prev,
                      vitals: {
                        ...prev.vitals,
                        heartRate: value,
                      },
                    }))
                  }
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
                  value={consultationForm.vitals.respiratoryRate}
                  error={vitalsErrors.respiratoryRate}
                  onChange={(value) =>
                    setConsultationForm((prev) => ({
                      ...prev,
                      vitals: {
                        ...prev.vitals,
                        respiratoryRate: value,
                      },
                    }))
                  }
                  onKeyDown={(event) => handleNumericKeyDown(event, 'respiratoryRate')}
                  onPaste={(event) => handleNumericPaste(event, 'respiratoryRate')}
                  min={6}
                  max={60}
                  allowDecimal={false}
                  suffix=" breaths/min"
                />
                <NumberInput
                  label="Temperature"
                  placeholder="__ .C"
                  value={consultationForm.vitals.temperature}
                  error={vitalsErrors.temperature}
                  onChange={(value) =>
                    setConsultationForm((prev) => ({
                      ...prev,
                      vitals: {
                        ...prev.vitals,
                        temperature: value,
                      },
                    }))
                  }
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
                  value={consultationForm.vitals.oxygenSaturation}
                  error={vitalsErrors.oxygenSaturation}
                  onChange={(value) =>
                    setConsultationForm((prev) => ({
                      ...prev,
                      vitals: {
                        ...prev.vitals,
                        oxygenSaturation: value,
                      },
                    }))
                  }
                  onKeyDown={(event) => handleNumericKeyDown(event, 'oxygenSaturation')}
                  onPaste={(event) => handleNumericPaste(event, 'oxygenSaturation')}
                  min={0}
                  max={100}
                  allowDecimal={false}
                  suffix=" %"
                />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Physical Exam Findings</Title>
                <Textarea
                  label={renderVoiceLabel('General', 'physicalExam.general')}
                  placeholder="e.g., Alert, oriented, no acute distress"
                  value={consultationForm?.physicalExam?.general ?? ''}
                  onChange={(event) => updatePhysicalExamField('general', event.currentTarget.value)}
                  autosize
                  minRows={2}
                />
                <Textarea
                  label={renderVoiceLabel('HEENT', 'physicalExam.heent')}
                  placeholder="e.g., PERRLA, EOMI, no pharyngeal erythema"
                  value={consultationForm?.physicalExam?.heent ?? ''}
                  onChange={(event) => updatePhysicalExamField('heent', event.currentTarget.value)}
                  autosize
                  minRows={2}
                />
                <Textarea
                  label={renderVoiceLabel('Cardiovascular', 'physicalExam.cardiovascular')}
                  placeholder="e.g., Regular rate/rhythm, no murmurs/rubs/gallops"
                  value={consultationForm?.physicalExam?.cardiovascular ?? ''}
                  onChange={(event) => updatePhysicalExamField('cardiovascular', event.currentTarget.value)}
                  autosize
                  minRows={2}
                />
                <Textarea
                  label={renderVoiceLabel('Respiratory', 'physicalExam.respiratory')}
                  placeholder="e.g., Clear to auscultation bilaterally, no wheeze"
                  value={consultationForm?.physicalExam?.respiratory ?? ''}
                  onChange={(event) => updatePhysicalExamField('respiratory', event.currentTarget.value)}
                  autosize
                  minRows={2}
                />
                <Textarea
                  label={renderVoiceLabel('Abdomen', 'physicalExam.abdomen')}
                  placeholder="e.g., Soft, non-tender, non-distended"
                  value={consultationForm?.physicalExam?.abdomen ?? ''}
                  onChange={(event) => updatePhysicalExamField('abdomen', event.currentTarget.value)}
                  autosize
                  minRows={2}
                />
                <Textarea
                  label={renderVoiceLabel('Neuro', 'physicalExam.neuro')}
                  placeholder="e.g., AOx3, CN II-XII grossly intact"
                  value={consultationForm?.physicalExam?.neuro ?? ''}
                  onChange={(event) => updatePhysicalExamField('neuro', event.currentTarget.value)}
                  autosize
                  minRows={2}
                />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Assessment of Patient Capacity</Title>
                <Textarea
                  label={renderVoiceLabel('Patient Capacity', 'capacity.assessment')}
                  placeholder="Document patient's decision-making capacity."
                  value={consultationForm?.capacity?.assessment ?? ''}
                  onChange={(event) => updateCapacityAssessment(event.currentTarget.value)}
                  autosize
                  minRows={4}
                />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Additional Notes</Title>
                <Textarea
                  label={renderVoiceLabel('Notes', 'consultation.additionalNotes')}
                  placeholder="Add any other clinically relevant observations, follow-up instructions, or contextual notes."
                  value={consultationForm?.additionalNotes ?? ''}
                  onChange={(event) => updateAdditionalNotes(event.currentTarget.value)}
                  autosize
                  minRows={4}
                />
              </Stack>
            </Paper>
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="diagnose" pt="md">
          <Stack gap="md">
            {(isVoiceRecording || isVoiceTranscribing) ? (
              <Text size="xs" c="dimmed">
                Use microphone for auto-fill, then edit if needed.
              </Text>
            ) : null}
            {voiceError ? (
              <Alert color="red" variant="light">{voiceError}</Alert>
            ) : null}
            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Diagnosis</Title>
                <TextInput
                  label={renderVoiceLabel('Primary Diagnosis', 'diagnosis.primaryDiagnosis')}
                  placeholder="e.g., Acute viral upper respiratory infection"
                  value={diagnoseForm.primaryDiagnosis}
                  onChange={(event) => updateDiagnoseField('primaryDiagnosis', event.currentTarget.value)}
                />
                <Textarea
                  label={renderVoiceLabel('Differential Diagnosis', 'diagnosis.differentialDiagnosis')}
                  placeholder="List possible alternatives and reasoning"
                  value={diagnoseForm.differentialDiagnosis}
                  onChange={(event) => updateDiagnoseField('differentialDiagnosis', event.currentTarget.value)}
                  autosize
                  minRows={3}
                />
                <Textarea
                  label={renderVoiceLabel('Clinical Impression', 'diagnosis.clinicalImpression')}
                  placeholder="Summarize key findings supporting diagnosis"
                  value={diagnoseForm.clinicalImpression}
                  onChange={(event) => updateDiagnoseField('clinicalImpression', event.currentTarget.value)}
                  autosize
                  minRows={3}
                />
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="sm">
                <Title order={4}>Prescriptions</Title>
                <Button variant="light" size="xs" onClick={addPrescriptionEntry}>
                  + Add Prescription
                </Button>

                {(diagnoseForm.prescriptions ?? []).map((prescription, index) => (
                  <Paper key={`prescription-${index}`} withBorder radius="sm" p="sm">
                    <Stack gap="sm">
                      <Group justify="space-between" align="center">
                        <Text fw={500}>Prescription {index + 1}</Text>
                        <ActionIcon
                          variant="light"
                          color="red"
                          size="sm"
                          aria-label="Remove prescription"
                          onClick={() => removePrescriptionEntry(index)}
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Group>
                      <TextInput
                        label={renderVoiceLabel('Medication Name', `prescription.${index}.medicationName`)}
                        placeholder="e.g., Amoxicillin"
                        value={prescription.medicationName}
                        onChange={(event) =>
                          updatePrescriptionField(index, 'medicationName', event.currentTarget.value)
                        }
                      />
                      <TextInput
                        label={renderVoiceLabel('Dosage', `prescription.${index}.dosage`)}
                        placeholder="e.g., 500 mg PO BID x 7 days"
                        value={prescription.dosage}
                        onChange={(event) => updatePrescriptionField(index, 'dosage', event.currentTarget.value)}
                      />
                      <TextInput
                        label={renderVoiceLabel('RX Number', `prescription.${index}.rxNumber`)}
                        placeholder="e.g., RX-2026-00123"
                        value={prescription.rxNumber}
                        onChange={(event) => updatePrescriptionField(index, 'rxNumber', event.currentTarget.value)}
                      />
                      <Textarea
                        label={renderVoiceLabel('Instructions', `prescription.${index}.instructions`)}
                        placeholder="e.g., Take with food. Complete full course."
                        value={prescription.instructions}
                        onChange={(event) =>
                          updatePrescriptionField(index, 'instructions', event.currentTarget.value)
                        }
                        autosize
                        minRows={2}
                      />
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Paper>
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="finish" pt="md">
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              Review the session summary below before discharging the patient.
            </Text>
            {sessionError ? (
              <Text c="red" size="sm">{sessionError}</Text>
            ) : null}
            {sessionStatusMessage ? (
              <Text c="green" size="sm">{sessionStatusMessage}</Text>
            ) : null}
            {isSessionFinalized ? (
              <Text c="green" size="sm" fw={500}>This session has been finalized.</Text>
            ) : null}

            <Paper withBorder radius="md" p="md">
              <Stack gap="md">
                <Title order={4}>Consultation</Title>
                <Divider />

                <Title order={5}>Vital Signs</Title>
                <Group grow>
                  <Box>
                    <Text size="sm" c="dimmed">Blood Pressure</Text>
                    <Text>
                      {consultationForm.vitals.bloodPressureSystolic && consultationForm.vitals.bloodPressureDiastolic
                        ? `${consultationForm.vitals.bloodPressureSystolic} / ${consultationForm.vitals.bloodPressureDiastolic} mmHg`
                        : '—'}
                    </Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Heart Rate</Text>
                    <Text>{consultationForm.vitals.heartRate ? `${consultationForm.vitals.heartRate} bpm` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Respiratory Rate</Text>
                    <Text>{consultationForm.vitals.respiratoryRate ? `${consultationForm.vitals.respiratoryRate} breaths/min` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Temperature</Text>
                    <Text>{consultationForm.vitals.temperature ? `${consultationForm.vitals.temperature} °C` : '—'}</Text>
                  </Box>
                  <Box>
                    <Text size="sm" c="dimmed">Oxygen Saturation</Text>
                    <Text>{consultationForm.vitals.oxygenSaturation ? `${consultationForm.vitals.oxygenSaturation}%` : '—'}</Text>
                  </Box>
                </Group>

                <Divider variant="dashed" />

                <Title order={5}>Physical Exam Findings</Title>
                {[
                  { label: 'General', key: 'general' },
                  { label: 'HEENT', key: 'heent' },
                  { label: 'Cardiovascular', key: 'cardiovascular' },
                  { label: 'Respiratory', key: 'respiratory' },
                  { label: 'Abdomen', key: 'abdomen' },
                  { label: 'Neuro', key: 'neuro' },
                ].map(({ label, key }) => (
                  <Box key={key}>
                    <Text size="sm" c="dimmed">{label}</Text>
                    <Text>{consultationForm?.physicalExam?.[key] || '—'}</Text>
                  </Box>
                ))}

                <Divider variant="dashed" />

                <Title order={5}>Assessment of Patient Capacity</Title>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{consultationForm?.capacity?.assessment || '—'}</Text>

                <Divider variant="dashed" />

                <Title order={5}>Additional Notes</Title>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{consultationForm?.additionalNotes || '—'}</Text>
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="md">
                <Title order={4}>Diagnosis</Title>
                <Divider />
                <Box>
                  <Text size="sm" c="dimmed">Primary Diagnosis</Text>
                  <Text>{diagnoseForm.primaryDiagnosis || '—'}</Text>
                </Box>
                <Box>
                  <Text size="sm" c="dimmed">Differential Diagnosis</Text>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>{diagnoseForm.differentialDiagnosis || '—'}</Text>
                </Box>
                <Box>
                  <Text size="sm" c="dimmed">Clinical Impression</Text>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>{diagnoseForm.clinicalImpression || '—'}</Text>
                </Box>
              </Stack>
            </Paper>

            <Paper withBorder radius="md" p="md">
              <Stack gap="md">
                <Title order={4}>Prescriptions</Title>
                <Divider />
                {diagnoseForm.prescriptions.length === 0 ? (
                  <Text c="dimmed">No prescriptions recorded.</Text>
                ) : (
                  diagnoseForm.prescriptions.map((rx, index) => (
                    <Paper key={`recap-rx-${index}`} withBorder radius="sm" p="sm">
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
                color="blue"
                size="md"
                leftSection={<IconEdit size={16} />}
                loading={isSessionBusy}
                onClick={saveSessionRecord}
              >
                Save Session
              </Button>
              <Button
                color="green"
                size="md"
                leftSection={<IconCheck size={16} />}
                loading={isSessionBusy}
                disabled={isSessionFinalized}
                onClick={finalizeAndDischarge}
              >
                Discharge Patient
              </Button>
            </Group>
          </Stack>
        </Tabs.Panel>
      </Tabs>



    </Stack>
  );
}
