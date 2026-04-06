import { useRef, useState, useEffect } from "react";
import {
  Button,
  Group,
  Text,
  useMantineTheme,
  Container,
  Stack,
  Box,
  ThemeIcon,
  Alert,
  Paper,
  Badge,
  Avatar,
  Modal,
  Textarea,
  Progress,
  TextInput,
  ScrollArea,
  Divider,
  ActionIcon,
  Card,
  Tabs,
} from "@mantine/core";
import { IconMicrophone, IconCheck, IconArrowRight, IconSearch, IconX } from "@tabler/icons-react";
import styles from "./VoiceScribe.module.css";
import { transcribeAudio, upsertDoctorSessionRecord, getDoctorSessionRecord } from "../../services/api";
import { searchPatients, getPatientConsultations } from "../../services/patientService";
import Cookies from 'js-cookie';

export function VoiceScribe() {
  const isTestMode = import.meta.env.MODE === "test";
  const demoPatient = {
    first_name: "Test",
    last_name: "Patient",
    user: 1,
    medical_record_number: "MRN-0001",
  };
  const demoConsultation = {
    visit_date: new Date().toISOString(),
    chief_complaint: "Demo consultation",
    status: "completed",
  };
  const demoField = {
    id: "primaryDiagnosis",
    label: "Primary Diagnosis",
    path: "diagnosis.primaryDiagnosis",
  };

  const theme = useMantineTheme();
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const recordingStartTimeRef = useRef(null);
  const progressIntervalRef = useRef(null);

  // Patient, consultation, and field selection state
  const [selectedPatient, setSelectedPatient] = useState(isTestMode ? demoPatient : null);
  const [selectedConsultation, setSelectedConsultation] = useState(isTestMode ? demoConsultation : null);
  const [selectedField, setSelectedField] = useState(isTestMode ? demoField : null);
  
  // Modal states
  const [showPatientSearchModal, setShowPatientSearchModal] = useState(false);
  const [showConsultationModal, setShowConsultationModal] = useState(false);
  const [showFieldModal, setShowFieldModal] = useState(false);
  
  // Search and data loading states
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [patientSearchResults, setPatientSearchResults] = useState([]);
  const [searchingPatients, setSearchingPatients] = useState(false);
  
  const [consultations, setConsultations] = useState([]);
  const [loadingConsultations, setLoadingConsultations] = useState(false);
  const [selectedSessionRecord, setSelectedSessionRecord] = useState(null);

  // Recording and transcription state
  const [isRecording, setIsRecording] = useState(false);
  const [transcribedText, setTranscribedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [showRecordingConfirm, setShowRecordingConfirm] = useState(false);
  const [showFinalizeConfirm, setShowFinalizeConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Progress tracking state
  const [transcriptionProgress, setTranscriptionProgress] = useState(0);
  const [estimatedTranscriptionTime, setEstimatedTranscriptionTime] = useState(0);

  // Field selections for the modals
  const FIELD_GROUPS = {
    consultation: {
      label: 'Consultation',
      fields: [
        { id: 'additionalNotes', label: 'Additional Notes', path: 'consultation.additionalNotes' }
      ]
    },
    assessment: {
      label: 'Assessment',
      fields: [
        { id: 'capacityAssessment', label: 'Patient Capacity Assessment', path: 'consultation.capacityAssessment' }
      ]
    },
    diagnosis: {
      label: 'Diagnosis',
      fields: [
        { id: 'primaryDiagnosis', label: 'Primary Diagnosis', path: 'diagnosis.primaryDiagnosis' },
        { id: 'differentialDiagnosis', label: 'Differential Diagnosis', path: 'diagnosis.differentialDiagnosis' },
        { id: 'clinicalImpression', label: 'Clinical Impression', path: 'diagnosis.clinicalImpression' }
      ]
    }
  };

  // Check microphone permission on component mount
  useEffect(() => {
    const checkMicrophonePermission = async () => {
      try {
        const result = await navigator.permissions.query({
          name: "microphone",
        });
        setHasPermission(result.state === "granted");
      } catch (e) {
        setHasPermission(null);
      }
    };

    checkMicrophonePermission();
  }, []);

  // Cleanup debounce timer and progress interval on component unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  // Animate progress bar during transcription
  useEffect(() => {
    if (!loading || estimatedTranscriptionTime === 0) return;

    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    const intervalTime = (estimatedTranscriptionTime * 1000) / 90;
    const increment = 1;

    progressIntervalRef.current = setInterval(() => {
      setTranscriptionProgress((prev) => {
        if (prev >= 90) {
          if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
          }
          return 90;
        }
        return prev + increment;
      });
    }, intervalTime);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [loading, estimatedTranscriptionTime]);

  // Debounced patient search
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!patientSearchTerm.trim()) {
      setPatientSearchResults([]);
      return;
    }

    setSearchingPatients(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const response = await searchPatients(patientSearchTerm);
        setPatientSearchResults(response.data || []);
      } catch (err) {
        console.error('Error searching patients:', err);
        setPatientSearchResults([]);
      } finally {
        setSearchingPatients(false);
      }
    }, 300);
  }, [patientSearchTerm]);

  const selectPatient = async (patient) => {
    setSelectedPatient(patient);
    setShowPatientSearchModal(false);
    setPatientSearchTerm("");
    setPatientSearchResults([]);
    
    // Load consultations for this patient using the actual user ID
    await loadConsultations(patient.user);
    setShowConsultationModal(true);
  };

  const loadConsultations = async (patientUserId) => {
    setLoadingConsultations(true);
    try {
      let allConsultations = [];

      // Fetch current active queue entries for this patient
      try {
        const queueResponse = await fetch(`${import.meta.env.VITE_API_URL}/queue/`, {
          headers: { Authorization: `Bearer ${Cookies.get('accessToken')}` },
        });
        
        if (queueResponse.ok) {
          const queueData = await queueResponse.json();
          const queueEntries = Array.isArray(queueData) ? queueData : queueData.results || [];
          // Filter for this patient and exclude pending_assignment status
          const patientQueueEntries = queueEntries.filter(entry => 
            entry.patient === patientUserId && entry.status !== 'pending_assignment'
          );
          allConsultations = allConsultations.concat(patientQueueEntries);
        }
      } catch (err) {
        console.error('Error fetching queue entries:', err);
      }

      // Fetch doctor's own archived sessions with this patient
      try {
        const archiveResponse = await fetch(`${import.meta.env.VITE_API_URL}/doctor-patient-sessions/`, {
          headers: { Authorization: `Bearer ${Cookies.get('accessToken')}` },
        });
        
        if (archiveResponse.ok) {
          const archiveData = await archiveResponse.json();
          const archivedSessions = Array.isArray(archiveData) ? archiveData : archiveData.results || [];
          
          // Filter for this patient only
          const patientArchived = archivedSessions.filter(session => session.patientUserId === patientUserId);
          
          // Convert archived session format to match queue entry format
          const convertedArchived = patientArchived.map(session => ({
            id: session.queueEntryId,
            visit_date: new Date(session.checkInTime).toISOString().split('T')[0],
            check_in_time: session.checkInTime,
            chief_complaint: session.reasonForVisit,
            status: 'completed',
            patient: patientUserId,
          }));
          
          allConsultations = allConsultations.concat(convertedArchived);
        }
      } catch (err) {
        console.error('Error fetching archived sessions:', err);
      }

      // Remove duplicates (by id) and sort by visit_date descending (newest first)
      const uniqueConsultations = Array.from(
        new Map(allConsultations.map(c => [c.id, c])).values()
      );
      
      const sorted = uniqueConsultations.sort((a, b) => {
        const dateA = new Date(a.visit_date || a.check_in_time);
        const dateB = new Date(b.visit_date || b.check_in_time);
        return dateB - dateA;
      });
      
      setConsultations(sorted);
    } catch (err) {
      console.error('Error loading consultations:', err);
      setError('Failed to load consultations for this patient');
      setConsultations([]);
    } finally {
      setLoadingConsultations(false);
    }
  };

  const selectConsultation = async (consultation) => {
    setSelectedConsultation(consultation);
    setShowConsultationModal(false);
    
    // Fetch session record data to pre-populate fields
    try {
      const sessionRecord = await getDoctorSessionRecord(consultation.id);
      setSelectedSessionRecord(sessionRecord.data);
    } catch (err) {
      console.error('Error fetching session record:', err);
      setSelectedSessionRecord(null);
    }
    
    setShowFieldModal(true);
  };

  const selectField = (field) => {
    setSelectedField(field);
    setShowFieldModal(false);
    // Pre-populate textarea with existing text if available
    const existingText = getFieldValue(field.path);
    console.log('Selected field:', field, 'Path:', field.path, 'Existing text:', existingText);
    console.log('Session record:', selectedSessionRecord);
    if (existingText && existingText.trim()) {
      setTranscribedText(existingText);
    }
  };

  const getFieldValue = (fieldPath) => {
    if (!selectedSessionRecord) return "";
    
    const [category, fieldName] = fieldPath.split('.');
    
    // The session record API returns nested structure
    if (category === 'consultation') {
      if (fieldName === 'additionalNotes') {
        return selectedSessionRecord.consultation?.additionalNotes || "";
      } else if (fieldName === 'capacityAssessment') {
        return selectedSessionRecord.consultation?.capacity?.assessment || "";
      }
    } else if (category === 'diagnosis') {
      if (fieldName === 'primaryDiagnosis') {
        return selectedSessionRecord.diagnosis?.primaryDiagnosis || "";
      } else if (fieldName === 'differentialDiagnosis') {
        return selectedSessionRecord.diagnosis?.differentialDiagnosis || "";
      } else if (fieldName === 'clinicalImpression') {
        return selectedSessionRecord.diagnosis?.clinicalImpression || "";
      }
    }
    
    return "";
  };

  const requestMicrophoneAccess = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      setHasPermission(true);
      return stream;
    } catch (err) {
      setError("Microphone access denied. Please enable permissions in your browser.");
      setHasPermission(false);
      throw err;
    }
  };

  const startRecording = async () => {
    if (transcribedText.trim()) {
      setShowRecordingConfirm(true);
      return;
    }

    await startRecordingInternal();
  };

  const startRecordingInternal = async (continueMode = false) => {
    try {
      setError(null);
      recordingStartTimeRef.current = Date.now();
      let stream = streamRef.current;

      if (!stream) {
        stream = await requestMicrophoneAccess();
        streamRef.current = stream;
      }

      if (!continueMode) {
        audioChunksRef.current = [];
      }
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        await handleRecordingComplete(continueMode);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error starting recording:", err);
      setError(
        "Failed to start recording. Please check your microphone permissions."
      );
    }
  };

  const confirmStartNewRecording = async () => {
    setShowRecordingConfirm(false);
    setTranscribedText("");
    audioChunksRef.current = [];
    await startRecordingInternal();
  };

  const confirmContinueRecording = async () => {
    setShowRecordingConfirm(false);
    await startRecordingInternal(true);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleRecordingComplete = async (continueMode = false) => {
    try {
      const recordingDuration = recordingStartTimeRef.current ? (Date.now() - recordingStartTimeRef.current) / 1000 : 10;
      const estimatedTime = Math.max(recordingDuration * 0.5, 5);
      setEstimatedTranscriptionTime(estimatedTime);
      setTranscriptionProgress(0);
      
      setLoading(true);
      setError(null);

      const audioBlob = new Blob(audioChunksRef.current, {
        type: "audio/wav",
      });

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
        streamRef.current = null;
      }

      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.wav");

      const response = await transcribeAudio(formData);
      const newText = response.data.text;

      let combinedText;
      if (continueMode && transcribedText.trim()) {
        combinedText = transcribedText.trim() + " " + newText.trim();
      } else {
        combinedText = newText;
      }
      
      setTranscribedText(combinedText);
      audioChunksRef.current = [];
    } catch (err) {
      console.error("Transcription error:", err);
      setError(
        err.response?.data?.error ||
        "Failed to transcribe audio. Please try again."
      );
    } finally {
      setLoading(false);
      setTranscriptionProgress(100);
      setTimeout(() => setTranscriptionProgress(0), 500);
    }
  };

  const handleDiscard = () => {
    setShowDiscardConfirm(true);
  };

  const confirmDiscard = () => {
    setTranscribedText("");
    audioChunksRef.current = [];
    setShowDiscardConfirm(false);
  };

  const handleFinalizeRecord = () => {
    if (isTestMode) {
      saveToDatabase();
      return;
    }

    setShowFinalizeConfirm(true);
  };

  const confirmFinalizeRecord = async () => {
    setShowFinalizeConfirm(false);
    await saveToDatabase();
  };

  const saveToDatabase = async () => {
    if (!selectedConsultation || !selectedField || !transcribedText.trim()) {
      setError("Missing required fields for saving note");
      return;
    }

    setIsSaving(true);
    try {
      if (isTestMode) {
        setShowSuccess(true);
        setTimeout(() => {
          setShowSuccess(false);
        }, 2000);
        return;
      }

      // Build the payload based on selected field
      const payload = buildPayload(selectedField, transcribedText);
      
      // Update the doctor session record
      await upsertDoctorSessionRecord(selectedConsultation.id, payload);
      
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        // Reset for next recording
        setTranscribedText("");
        setSelectedPatient(null);
        setSelectedConsultation(null);
        setSelectedField(null);
        setSelectedSessionRecord(null);
      }, 2000);
    } catch (err) {
      console.error("Error saving note:", err);
      setError(
        err.response?.data?.detail ||
        "Failed to save note to database. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const buildPayload = (field, text) => {
    const [category, fieldName] = field.path.split('.');
    
    const payload = {};
    
    if (category === 'consultation') {
      payload.consultation = {};
      if (fieldName === 'additionalNotes') {
        payload.consultation.additionalNotes = text;
      } else if (fieldName === 'capacityAssessment') {
        payload.consultation.capacity = {
          assessment: text
        };
      }
    } else if (category === 'diagnosis') {
      payload.diagnosis = {};
      if (fieldName === 'primaryDiagnosis') {
        payload.diagnosis.primaryDiagnosis = text;
      } else if (fieldName === 'differentialDiagnosis') {
        payload.diagnosis.differentialDiagnosis = text;
      } else if (fieldName === 'clinicalImpression') {
        payload.diagnosis.clinicalImpression = text;
      }
    }
    
    return payload;
  };

  const formatStatus = (status) => {
    if (!status) return '';
    return status
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const resetPatientSelection = () => {
    setSelectedPatient(null);
    setSelectedConsultation(null);
    setSelectedField(null);
    setSelectedSessionRecord(null);
    setTranscribedText("");
  };

  const isReadyToRecord = selectedPatient && selectedConsultation && selectedField;

  return (
    <Box className={styles.pageWrapper}>
      <Container size="100%" py="xl" px="lg" className={styles.mainContainer}>
        {/* Patient Search Modal */}
        <Modal
          opened={showPatientSearchModal}
          onClose={() => setShowPatientSearchModal(false)}
          title="Search Patient"
          centered
          size="md"
        >
          <Stack gap="md">
            <TextInput
              placeholder="e.g., John Doe or MRN-AB00-1234"
              icon={<IconSearch size={16} />}
              value={patientSearchTerm}
              onChange={(e) => setPatientSearchTerm(e.currentTarget.value)}
              autoFocus
            />
            
            {searchingPatients && (
              <Text size="sm" c="dimmed">Searching...</Text>
            )}
            
            {patientSearchResults.length > 0 && (
              <ScrollArea style={{ height: 300 }}>
                <Stack gap="xs">
                  {patientSearchResults.map((patient) => (
                    <Card
                      key={patient.id}
                      p="sm"
                      onClick={() => selectPatient(patient)}
                      style={{ cursor: 'pointer' }}
                      withBorder
                    >
                      <Group justify="space-between">
                        <Stack gap={2}>
                          <Text fw={600}>{patient.first_name} {patient.last_name}</Text>
                          <Text size="sm" c="dimmed">{patient.medical_record_number || `ID: ${patient.id}`}</Text>
                        </Stack>
                        <IconArrowRight size={16} />
                      </Group>
                    </Card>
                  ))}
                </Stack>
              </ScrollArea>
            )}
            
            {!searchingPatients && patientSearchTerm && patientSearchResults.length === 0 && (
              <Text size="sm" c="dimmed" ta="center">No patients found</Text>
            )}
            
            {!patientSearchTerm && (
              <Text size="sm" c="dimmed" ta="center">Enter a patient name or MRN to search</Text>
            )}
          </Stack>
        </Modal>

        {/* Consultation Selection Modal */}
        <Modal
          opened={showConsultationModal}
          onClose={() => setShowConsultationModal(false)}
          title={`Select Consultation for ${selectedPatient?.first_name} ${selectedPatient?.last_name}`}
          centered
          size="md"
        >
          <Stack gap="md">
            {loadingConsultations && (
              <Text size="sm" c="dimmed">Loading consultations...</Text>
            )}
            
            {consultations.length > 0 && (
              <ScrollArea style={{ height: 400 }}>
                <Stack gap="xs">
                  {consultations
                    .filter(consultation => consultation.status !== 'completed')
                    .map((consultation) => (
                    <Card
                      key={consultation.id}
                      p="sm"
                      onClick={() => selectConsultation(consultation)}
                      style={{ cursor: 'pointer' }}
                      withBorder
                    >
                      <Stack gap={4}>
                        <Group justify="space-between">
                          <Text fw={600}>{new Date(consultation.visit_date).toLocaleDateString()}</Text>
                          <Badge size="sm" variant="light">
                            {formatStatus(consultation.status)}
                          </Badge>
                        </Group>
                        <Text size="sm" c="dimmed" lineClamp={2}>
                          {consultation.chief_complaint || 'No chief complaint'}
                        </Text>
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              </ScrollArea>
            )}
            
            {!loadingConsultations && consultations.filter(c => c.status !== 'completed').length === 0 && (
              <Text size="sm" c="dimmed" ta="center">No active consultations available. (Completed consultations cannot be edited)</Text>
            )}
          </Stack>
        </Modal>

        {/* Field Selection Modal */}
        <Modal
          opened={showFieldModal}
          onClose={() => setShowFieldModal(false)}
          title="Select Field to Add Note"
          centered
          size="md"
        >
          <Stack gap="lg">
            {Object.entries(FIELD_GROUPS).map(([groupKey, group]) => (
              <div key={groupKey}>
                <Text fw={600} mb="xs" size="sm" c="dimmed" tt="uppercase">
                  {group.label}
                </Text>
                <Stack gap="xs">
                  {group.fields.map((field) => (
                    <Card
                      key={field.id}
                      p="sm"
                      onClick={() => selectField(field)}
                      style={{ cursor: 'pointer' }}
                      withBorder
                    >
                      <Group justify="space-between">
                        <Text fw={600}>{field.label}</Text>
                        <IconArrowRight size={16} />
                      </Group>
                    </Card>
                  ))}
                </Stack>
                <Divider my="md" />
              </div>
            ))}
          </Stack>
        </Modal>

        {/* Discard Confirmation Modal */}
        <Modal
          opened={showDiscardConfirm}
          onClose={() => setShowDiscardConfirm(false)}
          title="Discard Transcription?"
          centered
        >
          <Stack gap="lg">
            <Text>
              Are you sure you want to discard this transcribed text? This action cannot be undone.
            </Text>
            <Group justify="flex-end" gap="md">
              <Button
                variant="outline"
                onClick={() => setShowDiscardConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                color="red"
                onClick={confirmDiscard}
              >
                Discard
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Recording Confirmation Modal */}
        <Modal
          opened={showRecordingConfirm}
          onClose={() => setShowRecordingConfirm(false)}
          title="Start New Recording?"
          centered
        >
          <Stack gap="lg">
            <Text>
              You have existing transcribed text. What would you like to do?
            </Text>
            <Group justify="flex-end" gap="md">
              <Button
                variant="outline"
                onClick={() => setShowRecordingConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                color="grape"
                onClick={confirmContinueRecording}
              >
                Continue Recording
              </Button>
              <Button
                color="blue"
                onClick={confirmStartNewRecording}
              >
                Start New Recording
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Finalize Confirmation Modal */}
        <Modal
          opened={showFinalizeConfirm}
          onClose={() => setShowFinalizeConfirm(false)}
          title="Finalize Record?"
          centered
        >
          <Stack gap="lg">
            <Stack gap="sm">
              <Group>
                <Text fw={600}>Patient:</Text>
                <Text>{selectedPatient?.first_name} {selectedPatient?.last_name}</Text>
              </Group>
              <Group>
                <Text fw={600}>Date:</Text>
                <Text>{selectedConsultation && new Date(selectedConsultation.visit_date).toLocaleDateString()}</Text>
              </Group>
              <Group>
                <Text fw={600}>Field:</Text>
                <Text>{selectedField?.label}</Text>
              </Group>
            </Stack>
            <Divider />
            <Text size="sm" c="dimmed">
              The transcribed note will be saved to the patient's record and will be visible to both doctor and patient.
            </Text>
            <Group justify="flex-end" gap="md">
              <Button
                variant="outline"
                onClick={() => setShowFinalizeConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                color="green"
                onClick={confirmFinalizeRecord}
                loading={isSaving}
              >
                Save Note
              </Button>
            </Group>
          </Stack>
        </Modal>

        <Stack gap="lg" style={{ height: "auto" }}>
          {error && (
            <Alert color="red" title="Error">
              {error}
            </Alert>
          )}

          {showSuccess && (
            <Alert
              icon={<IconCheck size={16} />}
              title="Success"
              color="green"
            >
              Successfully added voice note to patient record
            </Alert>
          )}

          {/* Patient Assignment Section */}
          {!selectedPatient ? (
            <Paper className={styles.assigningSection} p="md">
              <Stack gap="sm" align="center">
                <Text size="md" fw={600} c="dimmed">
                  No Patient Selected
                </Text>
                <Button
                  onClick={() => setShowPatientSearchModal(true)}
                  size="md"
                >
                  Search & Select Patient
                </Button>
              </Stack>
            </Paper>
          ) : (
            <Paper className={styles.assigningSection} p="md">
              <Stack gap="md">
                <Group justify="space-between" align="center">
                  <Group gap="sm">
                    <Text size="md" fw={600} c="dimmed" tt="uppercase">
                      Patient Assignment:
                    </Text>
                  </Group>
                  <Button
                    variant="subtle"
                    rightSection={<IconArrowRight size={16} />}
                    size="md"
                    onClick={() => setShowPatientSearchModal(true)}
                  >
                    Change Patient
                  </Button>
                </Group>
                  <Text size="sm" c="dimmed">
                    Assigning note to patient record.
                  </Text>
                
                <Stack gap="xs">
                  <Group justify="space-between" align="flex-start">
                    <Stack gap={0}>
                      <Text fw={600}>{selectedPatient.first_name} {selectedPatient.last_name}</Text>
                      <Text size="sm" c="dimmed">{selectedPatient.medical_record_number || `ID: ${selectedPatient.user}`}</Text>
                    </Stack>
                    <Badge variant="light">Selected</Badge>
                  </Group>
                </Stack>

                <Divider />

                <Stack gap="xs">
                  <Group justify="space-between" align="flex-start">
                    {selectedConsultation ? (
                      <>
                        <Stack gap={0}>
                          <Text fw={600}>{new Date(selectedConsultation.visit_date).toLocaleDateString()}</Text>
                          <Text size="sm" c="dimmed" lineClamp={2}>{selectedConsultation.chief_complaint}</Text>
                        </Stack>
                        <Group gap="xs">
                          <Badge variant="light" size="sm">{formatStatus(selectedConsultation.status)}</Badge>
                          <ActionIcon size="sm" variant="subtle" onClick={() => setShowConsultationModal(true)}>
                            <IconArrowRight size={14} />
                          </ActionIcon>
                        </Group>
                      </>
                    ) : (
                      <Text size="sm" c="dimmed">Click to select consultation</Text>
                    )}
                  </Group>
                  {!selectedConsultation && (
                    <Button variant="light" size="sm" onClick={() => setShowConsultationModal(true)}>
                      Select Consultation
                    </Button>
                  )}
                </Stack>

                {selectedConsultation && !selectedField && (
                  <>
                    <Divider />
                    <Stack gap="xs">
                      <Text size="sm" c="dimmed">Click to select field</Text>
                      <Button variant="light" size="sm" onClick={() => setShowFieldModal(true)}>
                        Select Field
                      </Button>
                    </Stack>
                  </>
                )}

                {selectedField && (
                  <>
                    <Divider />
                    <Group justify="space-between" align="flex-start">
                      <Stack gap={0}>
                        <Text fw={600}>{selectedField.label}</Text>
                      </Stack>
                      <Group gap="xs">
                        <Badge variant="filled" size="sm">Ready to Record</Badge>
                        <ActionIcon size="sm" variant="subtle" onClick={() => setShowFieldModal(true)}>
                          <IconArrowRight size={14} />
                        </ActionIcon>
                      </Group>
                    </Group>
                  </>
                )}
              </Stack>
            </Paper>
          )}

          {/* Main Content Area - Title and Status */}
          {isReadyToRecord && (
            <>
              <Group justify="space-between" align="center" mb="md">
                <Group gap="sm">
                  <ThemeIcon
                    variant="light"
                    size="xl"
                    color="blue"
                    radius="md"
                  >
                    <IconMicrophone size={32} />
                  </ThemeIcon>
                  <Text size="xl" fw={700}>
                    Post-Examination Voice Scribe
                  </Text>
                </Group>
                <Badge variant="light" color={isRecording ? "red" : "gray"}>
                  {isRecording ? "RECORDING..." : "TRANSCRIPTION"}
                </Badge>
              </Group>

              {/* Recording Section and Transcription */}
              <Stack gap="lg" style={{ flex: 1 }}>
                {/* Large Circular Recording Button */}
                <Box className={styles.circularButtonWrapper}>
                  {isRecording ? (
                    <button
                      onClick={stopRecording}
                      disabled={loading}
                      className={styles.circularRecordButton}
                      style={{ backgroundColor: "#ff4757" }}
                      title="Stop Recording"
                    >
                      <IconMicrophone size={28} color="white" />
                    </button>
                  ) : (
                    <button
                      onClick={startRecording}
                      disabled={loading}
                      className={styles.circularRecordButton}
                      style={{ backgroundColor: "#2196F3" }}
                      title="Start Recording"
                    >
                      <IconMicrophone size={28} color="white" />
                    </button>
                  )}
                </Box>

                {/* Button Label */}
                <Text size="lg" fw={600} ta="center">
                  {isRecording ? "Stop Recording" : "Start Recording"}
                </Text>

                {loading && (
                  <Box>
                    <Box className={styles.transcribingContainer}>
                      <Text className={styles.transcribingText}>
                        Transcribing
                      </Text>
                      <span className={styles.pulseDot}>.</span>
                      <span className={styles.pulseDot}>.</span>
                      <span className={styles.pulseDot}>.</span>
                    </Box>
                    <Progress
                      value={transcriptionProgress}
                      style={{ marginTop: "12px" }}
                      striped
                      animated
                      color="blue"
                    />
                  </Box>
                )}

                {!transcribedText && !isRecording && !loading && (
                  <Text c="dimmed" size="sm" ta="center">
                    Click to begin voice transcription
                  </Text>
                )}

                {/* Transcription Area - Below Button */}
                <Box style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                  <Text size="sm" fw={500} mb="xs">
                    Transcribed Text
                  </Text>

                  <Textarea
                    value={transcribedText || ""}
                    onChange={(e) => setTranscribedText(e.currentTarget.value)}
                    placeholder="Your transcribed text will appear here..."
                    className={styles.transcriptionTextarea}
                    styles={{
                      root: {
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        flex: 1,
                      },
                      wrapper: {
                        height: "100%",
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                      },
                      input: {
                        fontSize: "14px",
                        lineHeight: 1.6,
                        fontFamily: "inherit",
                        height: "100%",
                        minHeight: "300px",
                        flex: 1,
                        resize: "none",
                        overflow: "auto",
                      },
                    }}
                  />

                  {transcribedText && (
                    <Group justify="flex-end" gap="md" mt="md">
                      <Button
                        variant="outline"
                        color="gray"
                        onClick={handleDiscard}
                      >
                        Discard
                      </Button>
                      <Button
                        color="green"
                        onClick={handleFinalizeRecord}
                        loading={isSaving}
                      >
                        Finalize Record
                      </Button>
                    </Group>
                  )}
                </Box>
              </Stack>
            </>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
