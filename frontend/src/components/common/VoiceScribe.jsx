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
  Card,
  Tooltip,
  Textarea,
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
  const [grammarIssues, setGrammarIssues] = useState(null);
  const [processingTranscription, setProcessingTranscription] = useState(false);
  const [recordingMode, setRecordingMode] = useState("replace"); // "replace" or "continue"
  
  // Interactive text state
  const [showWordPopup, setShowWordPopup] = useState(false);
  const [selectedWordState, setSelectedWordState] = useState(null); // { offset, word, issue, suggestions }
  const [wordIssuesMap, setWordIssuesMap] = useState({}); // Map of offset -> issue
  const [editMode, setEditMode] = useState(false); // Toggle between interactive and edit mode
  const [ignoredIssues, setIgnoredIssues] = useState(new Set()); // Set of ignored issue offsets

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

  // Cleanup debounce timer on component unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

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
    setGrammarIssues(null);
    setWordIssuesMap({});
    setIgnoredIssues(new Set());
    audioChunksRef.current = [];
    await startRecordingInternal();
  };

  const confirmContinueRecording = async () => {
    setShowRecordingConfirm(false);
    // Don't reset transcribedText, grammarIssues, or wordIssuesMap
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
      
      // Post-process combined transcription to identify medical terms
      await processTranscriptionForSuggestions(combinedText);
    } catch (err) {
      console.error("Transcription error:", err);
      setError(
        err.response?.data?.error ||
        "Failed to transcribe audio. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const processTranscriptionForSuggestions = async (text) => {
    try {
      setProcessingTranscription(true);
      const response = await api.post("/process-transcription/", { text });

      if (response.status === 200) {
        setGrammarIssues(response.data.issues);
        // Build a map of word offsets to issues for quick lookup
        setWordIssuesMap(buildWordIssuesMap(response.data.issues));
      } else {
        console.warn("Failed to process transcription for grammar checking");
      }
    } catch (err) {
      console.error("Error processing transcription:", err);
    } finally {
      setProcessingTranscription(false);
    }
  };

  // Debounced version for real-time processing while editing
  const handleEditWithDebounce = (newText) => {
    setTranscribedText(newText);
    
    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    // Set new timer for processing after user stops typing
    debounceTimerRef.current = setTimeout(() => {
      if (newText.trim()) {
        processTranscriptionForSuggestions(newText);
      }
    }, 800); // Wait 800ms after user stops typing
  };

  const handleConfirm = () => {
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      // Reset for next recording
      setTranscribedText("");
      setGrammarIssues(null);
    }, 2000);
  };

  const handleDiscard = () => {
    setShowDiscardConfirm(true);
  };

  const confirmDiscard = () => {
    setTranscribedText("");
    audioChunksRef.current = [];
    setShowDiscardConfirm(false);
    setGrammarIssues(null);
    setWordIssuesMap({});
    setIgnoredIssues(new Set());
  };

  // Build a map of word offsets to their issues for quick lookup
  const buildWordIssuesMap = (issues) => {
    const map = {};
    if (!issues) return map;

    const categories = ['spelling', 'grammar', 'typos', 'compounding'];
    categories.forEach(category => {
      issues[category].forEach(issue => {
        map[issue.offset] = { ...issue, category };
      });
    });
    return map;
  };

  // Get the color for an issue type
  const getIssueColor = (category) => {
    const colors = {
      spelling: '#ff6b6b', // red
      grammar: '#4dabf7', // blue
      typos: '#ffa94d', // orange
      compounding: '#cc5de8', // purple
    };
    return colors[category] || '#999';
  };

  // Handle word click to show popup
  const handleWordClick = (offset, word, issue) => {
    setSelectedWordState({
      offset,
      word,
      issue,
      suggestions: issue ? issue.suggestions : [],
    });
    setShowWordPopup(true);
  };

  // Apply a correction for the clicked word
  const applyWordCorrection = async (suggestion) => {
    try {
      const { offset, word } = selectedWordState;
      
      // Create a copy of the text and replace the word at the offset
      let correctedText = transcribedText;
      correctedText = correctedText.slice(0, offset) + suggestion + correctedText.slice(offset + word.length);
      
      setTranscribedText(correctedText);
      setShowWordPopup(false);
      setSelectedWordState(null);
      
      // Reprocess the corrected text
      await processTranscriptionForSuggestions(correctedText);
    } catch (err) {
      console.error("Error applying correction:", err);
      setError("Failed to apply correction");
    }
  };

  // Ignore an issue for a specific word
  const handleIgnoreIssue = () => {
    const { offset } = selectedWordState;
    const newIgnoredSet = new Set(ignoredIssues);
    newIgnoredSet.add(offset);
    setIgnoredIssues(newIgnoredSet);
    setShowWordPopup(false);
    setSelectedWordState(null);
  };

  // Render the interactive text with clickable words
  const renderInteractiveText = () => {
    if (!transcribedText) {
      return <Text c="dimmed">No transcribed text yet...</Text>;
    }

    // Helper function to handle line breaks in text
    const renderTextWithLineBreaks = (text, keyPrefix) => {
      const parts = text.split('\n');
      return parts.map((part, idx) => (
        <span key={`${keyPrefix}-${idx}`}>
          {part}
          {idx < parts.length - 1 && <br />}
        </span>
      ));
    };

    const words = [];
    let lastIndex = 0;

    // Regex to find all words
    const wordRegex = /\b\w+\b/g;
    let match;

    while ((match = wordRegex.exec(transcribedText)) !== null) {
      const wordStart = match.index;
      const wordEnd = match.index + match[0].length;
      const word = match[0];

      // Add any text before this word (with line break support)
      if (lastIndex < wordStart) {
        const textBefore = transcribedText.slice(lastIndex, wordStart);
        words.push(
          <span key={`text-${lastIndex}`}>
            {renderTextWithLineBreaks(textBefore, `text-${lastIndex}`)}
          </span>
        );
      }

      // Check if this word has an issue (and is not ignored)
      const issue = wordIssuesMap[wordStart];
      const isIgnored = ignoredIssues.has(wordStart);
      const shouldHighlight = issue && !isIgnored;
      const color = shouldHighlight ? getIssueColor(issue.category) : 'inherit';

      words.push(
        <Tooltip
          key={`word-${wordStart}`}
          label={shouldHighlight ? `${issue.category} issue - click to fix` : 'No issues'}
          withArrow
          position="top"
        >
          <span
            onClick={() => handleWordClick(wordStart, word, issue)}
            style={{
              cursor: 'pointer',
              color,
              textDecoration: shouldHighlight ? 'underline' : 'none',
              textDecorationColor: color,
              textDecorationStyle: 'wavy',
              fontWeight: shouldHighlight ? 500 : 'normal',
              padding: '2px 0',
              transition: 'all 0.2s ease',
              borderRadius: '2px',
              backgroundColor: shouldHighlight ? `${color}15` : 'transparent',
            }}
            onMouseEnter={(e) => {
              if (shouldHighlight) {
                e.currentTarget.style.backgroundColor = `${color}25`;
              }
            }}
            onMouseLeave={(e) => {
              if (shouldHighlight) {
                e.currentTarget.style.backgroundColor = `${color}15`;
              }
            }}
          >
            {word}
          </span>
        </Tooltip>
      );

      lastIndex = wordEnd;
    }

    // Add any remaining text (with line break support)
    if (lastIndex < transcribedText.length) {
      const textAfter = transcribedText.slice(lastIndex);
      words.push(
        <span key={`text-${lastIndex}`}>
          {renderTextWithLineBreaks(textAfter, `text-${lastIndex}`)}
        </span>
      );
    }

    return words;
  };

  return (
    <Box className={styles.pageWrapper}>
      <Container size="100%" py="xl" px="lg" className={styles.mainContainer}>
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
              <Box className={styles.transcribingContainer}>
                <Text className={styles.transcribingText}>
                  Transcribing
                </Text>
                <span className={styles.pulseDot}>.</span>
                <span className={styles.pulseDot}>.</span>
                <span className={styles.pulseDot}>.</span>
              </Box>
            )}

            {!transcribedText && !isRecording && !loading && (
              <Text c="dimmed" size="sm" ta="center">
                Click to begin voice transcription
              </Text>
            )}

            {/* Transcription Area - Below Button */}
            <Box style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <Group justify="space-between" align="center" mb="xs">
                <Text size="sm" fw={500}>
                  {editMode ? "Edit Text Directly" : "Transcribed Text (click words to fix)"}
                </Text>
                <Button
                  size="xs"
                  variant={editMode ? "filled" : "light"}
                  onClick={() => {
                    if (editMode) {
                      setEditMode(false);
                      // Reprocess text when exiting edit mode
                      if (transcribedText) {
                        processTranscriptionForSuggestions(transcribedText);
                      }
                    } else {
                      setEditMode(true);
                      // Clear ignored issues when entering edit mode since character offsets will change
                      setIgnoredIssues(new Set());
                    }
                  }}
                >
                  {editMode ? "Done Editing" : "Edit Directly"}
                </Button>
              </Group>

              {editMode ? (
                // Edit Mode - Textarea
                <Textarea
                  value={transcribedText || ""}
                  onChange={(e) => handleEditWithDebounce(e.currentTarget.value)}
                  placeholder="Edit your text here..."
                  className={styles.transcriptionTextarea}
                  autoFocus={true}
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
              ) : (
                // Interactive Mode - Click words to fix
                <Box 
                  className={styles.textareaContainer} 
                  style={{ 
                    flex: 1,
                    border: '1px solid var(--mantine-color-gray-3)',
                    borderRadius: '4px',
                    padding: '12px',
                    overflowY: 'auto',
                    lineHeight: 1.6,
                    fontSize: '14px',
                    backgroundColor: '#fff',
                    whiteSpace: 'normal',
                    wordWrap: 'break-word',
                    minHeight: '300px',
                    display: 'block',
                  }}
                >
                  {renderInteractiveText()}
                </Box>
              )}

              {processingTranscription && (
                <Text size="sm" c="blue" ta="center" mt="md">
                  Analyzing text...
                </Text>
              )}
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

        {/* Word Correction Popup Modal */}
        <Modal
          opened={showWordPopup}
          onClose={() => setShowWordPopup(false)}
          title={selectedWordState?.issue ? `Fix: "${selectedWordState?.word}"` : `No suggestions`}
          centered
          size="sm"
        >
          {selectedWordState?.issue ? (
            <Stack gap="md">
              <Box>
                <Text size="sm" fw={500} mb="xs">
                  Issue Type: <Badge>{selectedWordState.issue.category}</Badge>
                </Text>
                {selectedWordState.issue.message && (
                  <Text size="sm" c="dimmed">{selectedWordState.issue.message}</Text>
                )}
              </Box>
              <Box>
                <Text size="sm" fw={500} mb="xs">
                  Suggested Replacements:
                </Text>
                <Stack gap="xs">
                  {selectedWordState.suggestions && selectedWordState.suggestions.length > 0 ? (
                    selectedWordState.suggestions.map((suggestion, idx) => (
                      <Button
                        key={idx}
                        fullWidth
                        variant="light"
                        color={getIssueColor(selectedWordState.issue.category)}
                        onClick={() => applyWordCorrection(suggestion)}
                      >
                        {suggestion}
                      </Button>
                    ))
                  ) : (
                    <Text size="sm" c="dimmed">No suggestions available</Text>
                  )}
                </Stack>
              </Box>
              <Group justify="flex-end" gap="md">
                <Button
                  variant="default"
                  onClick={handleIgnoreIssue}
                >
                  Ignore This Issue
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowWordPopup(false)}
                >
                  Cancel
                </Button>
              </Group>
            </Stack>
          ) : (
            <Stack gap="md">
              <Text size="sm">This word has no issues detected.</Text>
              <Group justify="flex-end">
                <Button
                  onClick={() => setShowWordPopup(false)}
                >
                  Close
                </Button>
              </Group>
            </Stack>
          )}
        </Modal>
      </Container>
    </Box>
  );
}
