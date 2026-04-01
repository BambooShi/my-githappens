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
  Modal,
  Textarea,
  Progress,
  TextInput,
  ScrollArea,
  Divider,
  ActionIcon,
  Card,
} from "@mantine/core";
import { IconMicrophone, IconCheck, IconArrowRight, IconSearch } from "@tabler/icons-react";
import styles from "./VoiceScribe.module.css";
import { transcribeAudio } from "../../services/api";
import { searchPatients } from "../../services/patientService";
import Cookies from 'js-cookie';

export function NurseScribeHub() {
  const theme = useMantineTheme();
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const recordingStartTimeRef = useRef(null);
  const progressIntervalRef = useRef(null);

  // Patient and field selection state
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedQueueEntry, setSelectedQueueEntry] = useState(null);
  const [selectedField, setSelectedField] = useState(null);
  const [triageNoteData, setTriageNoteData] = useState(null);
  
  // Modal states
  const [showPatientSearchModal, setShowPatientSearchModal] = useState(false);
  const [showFieldModal, setShowFieldModal] = useState(false);
  
  // Search and data loading states
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [patientSearchResults, setPatientSearchResults] = useState([]);
  const [searchingPatients, setSearchingPatients] = useState(false);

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

  // Triage fields for selection
  const TRIAGE_FIELDS = [
    { id: 'chiefComplaint', label: 'Chief Complaint', path: 'triage.chiefComplaint' },
    { id: 'hpi', label: 'History of Present Illness', path: 'triage.hpi' },
    { id: 'allergies', label: 'Allergies', path: 'triage.allergies' },
    { id: 'currentMedications', label: 'Current Medications', path: 'triage.currentMedications' },
    { id: 'additionalNotes', label: 'Additional Notes', path: 'triage.additionalNotes' },
  ];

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
        const patients = response.data || [];
        
        // Get queue entries for these patients
        const queueResponse = await fetch(`${import.meta.env.VITE_API_URL}/queue/`, {
          headers: { Authorization: `Bearer ${Cookies.get('accessToken')}` },
        });
        
        let queueEntries = [];
        if (queueResponse.ok) {
          const queueData = await queueResponse.json();
          queueEntries = Array.isArray(queueData) ? queueData : queueData.results || [];
        }

        // Filter patients who have queue entries with checked_in or in_triage status
        const filteredPatients = patients.filter(patient => {
          return queueEntries.some(entry => 
            entry.patient === patient.user && 
            (entry.status === 'checked_in' || entry.status === 'in_triage')
          );
        });

        setPatientSearchResults(filteredPatients);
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
    
    // Get the queue entry for this patient
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/queue/`, {
        headers: { Authorization: `Bearer ${Cookies.get('accessToken')}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        const queueEntries = Array.isArray(data) ? data : data.results || [];
        
        // Find the queue entry for this patient with checked_in or in_triage status
        const entry = queueEntries.find(q => 
          q.patient === patient.user && 
          (q.status === 'checked_in' || q.status === 'in_triage')
        );

        if (entry) {
          setSelectedQueueEntry(entry);
          
          // Fetch the triage note data for this queue entry
          try {
            const triageResponse = await fetch(`${import.meta.env.VITE_API_URL}/triage-notes/${entry.id}/`, {
              headers: { Authorization: `Bearer ${Cookies.get('accessToken')}` },
            });
            
            if (triageResponse.ok) {
              const triageData = await triageResponse.json();
              setTriageNoteData(triageData);
            } else {
              setTriageNoteData(null);
            }
          } catch (err) {
            console.error('Error fetching triage note:', err);
            setTriageNoteData(null);
          }
          
          setShowFieldModal(true);
        } else {
          setError('No active queue entry found for this patient');
        }
      }
    } catch (err) {
      console.error('Error fetching queue entry:', err);
      setError('Failed to load queue entry for this patient');
    }
  };

  const selectField = (field) => {
    setSelectedField(field);
    setShowFieldModal(false);
    
    // Populate textarea with existing value if available
    const existingValue = getFieldValue(field);
    if (existingValue) {
      setTranscribedText(existingValue);
    } else {
      setTranscribedText("");
    }
  };

  const getFieldValue = (field) => {
    if (!triageNoteData) return null;
    
    const fieldId = field.id;
    const triageData = triageNoteData.triage || {};
    
    // API returns camelCase field names
    switch (fieldId) {
      case 'chiefComplaint':
        return triageData.chiefComplaint || null;
      case 'hpi':
        return triageData.hpi || null;
      case 'allergies':
        return triageData.allergies || null;
      case 'currentMedications':
        return triageData.currentMedications || null;
      case 'additionalNotes':
        return triageData.additionalNotes || null;
      default:
        return null;
    }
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
    setShowFinalizeConfirm(true);
  };

  const confirmFinalizeRecord = async () => {
    setShowFinalizeConfirm(false);
    await saveToDatabase();
  };

  const saveToDatabase = async () => {
    if (!selectedQueueEntry || !selectedField || !transcribedText.trim()) {
      setError("Missing required fields for saving note");
      return;
    }

    setIsSaving(true);
    try {
      // Build the payload based on selected field
      const payload = buildPayload(selectedField, transcribedText);
      
      // Update the triage note
      await fetch(`${import.meta.env.VITE_API_URL}/triage-notes/${selectedQueueEntry.id}/`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${Cookies.get('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        // Reset for next recording
        setTranscribedText("");
        setSelectedPatient(null);
        setSelectedQueueEntry(null);
        setSelectedField(null);
      }, 2000);
    } catch (err) {
      console.error("Error saving note:", err);
      setError("Failed to save note to database. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const buildPayload = (field, text) => {
    const [category, fieldName] = field.path.split('.');
    
    const payload = {};
    
    if (category === 'triage') {
      payload.triage = {};
      if (fieldName === 'chiefComplaint') {
        payload.triage.chiefComplaint = text;
      } else if (fieldName === 'hpi') {
        payload.triage.hpi = text;
      } else if (fieldName === 'allergies') {
        payload.triage.allergies = text;
      } else if (fieldName === 'currentMedications') {
        payload.triage.currentMedications = text;
      } else if (fieldName === 'additionalNotes') {
        payload.triage.additionalNotes = text;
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
    setSelectedQueueEntry(null);
    setSelectedField(null);
    setTriageNoteData(null);
    setTranscribedText("");
  };

  const isReadyToRecord = selectedPatient && selectedQueueEntry && selectedField;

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
              <Text size="sm" c="dimmed" ta="center">No checked-in patients found</Text>
            )}
            
            {!patientSearchTerm && (
              <Text size="sm" c="dimmed" ta="center">Enter a patient name or MRN to search</Text>
            )}
          </Stack>
        </Modal>

        {/* Field Selection Modal */}
        <Modal
          opened={showFieldModal}
          onClose={() => setShowFieldModal(false)}
          title={`Select Triage Field for ${selectedPatient?.first_name} ${selectedPatient?.last_name}`}
          centered
          size="md"
        >
          <Stack gap="lg">
            {TRIAGE_FIELDS.map((field) => (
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
                <Text fw={600}>Field:</Text>
                <Text>{selectedField?.label}</Text>
              </Group>
            </Stack>
            <Divider />
            <Text size="sm" c="dimmed">
              The transcribed note will be saved to the patient's triage record.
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
                
                <Stack gap="xs">
                  <Group justify="space-between" align="flex-start">
                    <Stack gap={0}>
                      <Text fw={600}>{selectedPatient.first_name} {selectedPatient.last_name}</Text>
                      <Text size="sm" c="dimmed">{selectedPatient.medical_record_number || `ID: ${selectedPatient.id}`}</Text>
                    </Stack>
                    <Badge variant="light">Selected</Badge>
                  </Group>
                </Stack>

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

                {!selectedField && (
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
              </Stack>
            </Paper>
          )}

          {/* Main Content Area */}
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
                    Triage Voice Scribe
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

                {/* Transcription Area */}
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
