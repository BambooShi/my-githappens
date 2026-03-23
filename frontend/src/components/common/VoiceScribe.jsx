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
} from "@mantine/core";
import { IconMicrophone, IconCheck, IconArrowRight } from "@tabler/icons-react";
import styles from "./VoiceScribe.module.css";
import { transcribeAudio } from "../../services/api";
import { api } from "../../services/api";

export function VoiceScribe() {
  const theme = useMantineTheme();
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const recordingStartTimeRef = useRef(null);
  const progressIntervalRef = useRef(null);

  // Mock patient data - in real implementation, this would come from props or API
  const [selectedPatient] = useState({
    name: "John Doe",
    id: "8Mffl-8B21",
    avatar: "JD",
  });

  const [isRecording, setIsRecording] = useState(false);
  const [transcribedText, setTranscribedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [showRecordingConfirm, setShowRecordingConfirm] = useState(false);
  
  // Progress tracking state
  const [transcriptionProgress, setTranscriptionProgress] = useState(0);
  const [estimatedTranscriptionTime, setEstimatedTranscriptionTime] = useState(0);

  // Check microphone permission on component mount
  useEffect(() => {
    const checkMicrophonePermission = async () => {
      try {
        const result = await navigator.permissions.query({
          name: "microphone",
        });
        setHasPermission(result.state === "granted");
      } catch (e) {
        // Fallback for browsers that don't support permissions query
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

    // Clear any existing interval
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    // Estimate 90ms per percentage point to reach 90% at estimated time
    const intervalTime = (estimatedTranscriptionTime * 1000) / 90; // milliseconds
    const increment = 1; // percentage points per interval

    progressIntervalRef.current = setInterval(() => {
      setTranscriptionProgress((prev) => {
        // Stop at 90%, will jump to 100% when loading completes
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
    // If there's already text, show confirmation
    if (transcribedText.trim()) {
      setShowRecordingConfirm(true);
      return;
    }

    // Otherwise, start recording directly
    await startRecordingInternal();
  };

  const startRecordingInternal = async (continueMode = false) => {
    try {
      setError(null);
      recordingStartTimeRef.current = Date.now(); // Track recording start time
      let stream = streamRef.current;

      // Request microphone access if not already granted
      if (!stream) {
        stream = await requestMicrophoneAccess();
        streamRef.current = stream;
      }

      // Only clear audio chunks if not in continue mode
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
    // Don't clear audioChunksRef - we'll append to it
    await startRecordingInternal(true); // true means "continue" mode
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleRecordingComplete = async (continueMode = false) => {
    try {
      // Calculate recording duration and set estimated transcription time
      const recordingDuration = recordingStartTimeRef.current ? (Date.now() - recordingStartTimeRef.current) / 1000 : 10; // in seconds
      // Whisper "medium" processes roughly 1 second of audio in 0.5 seconds on CPU
      // Use conservative estimate: multiply by 0.5x (60 seconds of audio = 30 seconds of processing)
      const estimatedTime = Math.max(recordingDuration * 0.5, 5); // minimum 5 seconds
      setEstimatedTranscriptionTime(estimatedTime);
      setTranscriptionProgress(0);
      
      setLoading(true);
      setError(null);

      // Create blob from audio chunks
      const audioBlob = new Blob(audioChunksRef.current, {
        type: "audio/wav",
      });

      // Stop the media stream after recording
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
        streamRef.current = null;
      }

      // Create FormData and send to backend
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.wav");

      const response = await transcribeAudio(formData);
      const newText = response.data.text;

      // Handle text combination based on mode
      let combinedText;
      if (continueMode && transcribedText.trim()) {
        // Append new transcription to existing with a space
        combinedText = transcribedText.trim() + " " + newText.trim();
      } else {
        combinedText = newText;
      }
      
      setTranscribedText(combinedText);

      // Clear audio chunks after successful transcription
      audioChunksRef.current = [];
    } catch (err) {
      console.error("Transcription error:", err);
      setError(
        err.response?.data?.error ||
        "Failed to transcribe audio. Please try again."
      );
    } finally {
      setLoading(false);
      setTranscriptionProgress(100); // Complete the progress bar
      setTimeout(() => setTranscriptionProgress(0), 500); // Reset after brief delay
    }
  };

  const handleConfirm = () => {
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      // Reset for next recording
      setTranscribedText("");
    }, 2000);
  };

  const handleDiscard = () => {
    setShowDiscardConfirm(true);
  };

  const confirmDiscard = () => {
    setTranscribedText("");
    audioChunksRef.current = [];
    setShowDiscardConfirm(false);
  };

  return (
    <Box className={styles.pageWrapper}>
      <Container size="100%" py="xl" px="lg" className={styles.mainContainer}>
        <Modal
          opened={showDiscardConfirm}
          onClose={() => setShowDiscardConfirm(false)}
          title="Discard Transcription?"
          centered
          classNames={{
            content: styles.darkModalContent,
            header: styles.darkModalHeader,
            title: styles.darkModalTitle,
            body: styles.darkModalBody,
          }}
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

        <Modal
          opened={showRecordingConfirm}
          onClose={() => setShowRecordingConfirm(false)}
          title="Start New Recording?"
          centered
          classNames={{
            content: styles.darkModalContent,
            header: styles.darkModalHeader,
            title: styles.darkModalTitle,
            body: styles.darkModalBody,
          }}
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
              Successfully added voice note
            </Alert>
          )}

          {/* Patient Assignment Section */}
          <Paper className={styles.assigningSection} p="md">
            <Group justify="space-between" align="center">
              <Group gap="sm">
                <Text size="md" fw={600} c="dimmed" tt="uppercase">
                  Assigning Note To:
                </Text>
                <Group gap="xs" className={styles.patientCard}>
                  <Avatar name={selectedPatient.avatar} color="blue" radius="md" />
                  <Stack gap={0}>
                    <Text fw={600} size="md">
                      {selectedPatient.name}
                    </Text>
                    <Text size="sm" c="dimmed">
                      ID: {selectedPatient.id}
                    </Text>
                  </Stack>
                </Group>
              </Group>
              <Button
                variant="subtle"
                rightSection={<IconArrowRight size={16} />}
                size="md"
              >
                Change Patient...
              </Button>
            </Group>
          </Paper>

          {/* Main Content Area - Title and Status */}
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
                    color="blue"
                    onClick={handleConfirm}
                  >
                    Finalize Record
                  </Button>
                </Group>
              )}
            </Box>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
