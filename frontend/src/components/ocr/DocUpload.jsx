import { useRef, useState, useEffect } from "react";
import {
  IconCloudUpload,
  IconDownload,
  IconX,
  IconCheck,
  IconAlertCircle,
  IconFileText,
  IconId,
  IconHeartbeat,
  IconPill,
} from "@tabler/icons-react";
import {
  Button,
  Group,
  Text,
  useMantineTheme,
  Modal,
  Textarea,
  Loader,
  Alert,
  Select,
} from "@mantine/core";
import { Dropzone, MIME_TYPES } from "@mantine/dropzone";

import classes from "./DropzoneButton.module.css";
import { uploadFile, uploadOcr, fetchPatients } from "../../services/api";

export function DropzoneButton() {
  const theme = useMantineTheme();
  const openRef = useRef();

  const [modalOpen, setModalOpen] = useState(false);
  const [editableText, setEditableText] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingConfirm, setLoadingConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fileType, setFileType] = useState("");
  const [patientId, setpatientId] = useState("");
  const [patients, setPatients] = useState([]);
  const [touchedFields, setTouchedFields] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  useEffect(() => {
    const getPatients = async () => {
      setLoading(true);
      try {
        const data = await fetchPatients("");
        setPatients(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Fetch failed", error);
        setPatients([]);
      } finally {
        setLoading(false);
      }
    };

    getPatients();
  }, []);

  useEffect(() => {
    console.log("Patients state actually updated to:", patients);
  }, [patients]); // This runs only AFTER the state successfully changes

  const handleUpload = async (files) => {
    try {
      if (!fileType) {
        setShowReject(true);
        setErrorMessage("File Type has not been selected yet");
        setTimeout(() => {
          setShowReject(false);
          setErrorMessage("");
        }, 2500);
        return;
      }

      setLoading(true);
      const response = await uploadFile(files[0], fileType);

      setSubmitted(false);
      setTouchedFields({});
      setErrorMessage("");
      // Open modal
      setEditableText(response.data.text);
      setModalOpen(true);
    } catch (error) {
      console.log("Upload failed: ", error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setSubmitted(true);

    const allReviewed = Object.keys(editableText)
      .filter(
        (key) =>
          editableText[key] && editableText[key].toString().trim() !== "",
      )
      .every((key) => touchedFields[key]);
    if (!patientId) {
      setErrorMessage("Please select a patient before confirming.");
      setShowReject(true);
      setTimeout(() => setShowReject(false), 2000);
      return;
    }

    setLoadingConfirm(true);
    try {
      const payload = {
        patient_id: patientId,
        document_type: fileType,
        ocr_results: editableText,
      };

      const response = await uploadOcr(payload);

      setShowSuccess(true);
      setModalOpen(false);
      setpatientId("");
      setEditableText("");

      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to save OCR data:", error);
      setErrorMessage("Failed to save to database. Please try again.");
      setShowReject(true);
    } finally {
      setLoadingConfirm(false);
    }
  };

  const handleReject = (files) => {
    const file = files[0];
    const error = file.errors[0];

    let message = "Invalid file.";
    if (error.code === "file-too-large") {
      message = "File is too large. Please keep it under 30MB.";
    } else if (error.code === "file-invalid-type") {
      message = "Invalid file type. Please upload a PDF, PNG, or JPEG.";
    }

    setErrorMessage(message);
    setShowReject(true);

    setTimeout(() => {
      setShowReject(false);
      setErrorMessage("");
    }, 2500);
  };

  return (
    <div className={classes.wrapper}>
      <Select
        label="Document type"
        placeholder="Choose a document type"
        data={["Government ID", "Medical History", "Prescription"]}
        defaultValue="Government ID"
        allowDeselect={false}
        radius="md"
        size="md"
        value={fileType}
        onChange={setFileType}
        classNames={{
          input: classes.darkSelectInput,
          dropdown: classes.darkSelectDropdown,
          option: classes.darkSelectOption,
        }}
      />
      {showReject && (
        <Alert
          icon={<IconAlertCircle size={16} />}
          title="Upload Rejected"
          color="red"
          mb="md"
          withCloseButton
          onClose={() => setShowReject(false)}
        >
          {errorMessage}
        </Alert>
      )}
      {showSuccess && (
        <Alert
          icon={<IconCheck size={16} />}
          title="Success"
          color="green"
          mb="md"
          withCloseButton
          onClose={() => setShowSuccess(false)}
        >
          Successfully added note to {patientId || "the patient"}
        </Alert>
      )}
      <Dropzone
        openRef={openRef}
        onDrop={handleUpload}
        onReject={(files) => handleReject(files)}
        className={classes.dropzone}
        radius="md"
        accept={[MIME_TYPES.pdf, MIME_TYPES.png, MIME_TYPES.jpeg]}
        maxSize={30 * 1024 ** 2}
        aria-label="Drop files here"
      >
        <div style={{ pointerEvents: "none" }}>
          {loading ? (
            <Group justify="center" py="xl">
              <Loader size="lg" />
            </Group>
          ) : (
            <>
              <Group justify="center">
                <Dropzone.Accept>
                  <IconDownload
                    size={50}
                    color={theme.colors.blue[6]}
                    stroke={1.5}
                  />
                </Dropzone.Accept>

                <Dropzone.Reject>
                  <IconX size={50} color={theme.colors.red[6]} stroke={1.5} />
                </Dropzone.Reject>

                <Dropzone.Idle>
                  <IconCloudUpload
                    size={50}
                    stroke={1.5}
                    className={classes.icon}
                  />
                </Dropzone.Idle>
              </Group>

              <Text ta="center" fw={700} fz="lg" mt="xl">
                <Dropzone.Accept>Drop files here</Dropzone.Accept>
                <Dropzone.Reject>
                  Pdf or image file less than 30mb
                </Dropzone.Reject>
                <Dropzone.Idle>Upload & Scan Handwritten Forms</Dropzone.Idle>
              </Text>

              <Text className={classes.description}>
                Drag & drop files here to upload. We can accept{" "}
                <i>.pdf, .png, .jpeg</i> files under 30mb.
              </Text>
            </>
          )}
        </div>
      </Dropzone>
      <Button
        className={classes.control}
        size="md"
        radius="xl"
        color={theme.colors.blue[6]}
        onClick={() => openRef.current?.()}
      >
        Select files
      </Button>
      <Modal
        opened={modalOpen}
        onClose={() => setConfirmCloseOpen(true)}
        title="Review OCR Text"
        size="xl"
        classNames={{
          content: classes.darkModalContent,
          header: classes.darkModalHeader,
          title: classes.darkModalTitle,
          body: classes.darkModalBody,
        }}
        styles={{
          content: {
            maxWidth: "900px",
            height: "80vh",
            display: "flex",
            flexDirection: "column",
          },
          body: {
            flex: 1,
            display: "flex",
            flexDirection: "column",
            padding: "24px",
            paddingBottom: "40px",
            overflow: "hidden",
          },
        }}
      >
        <Modal
          opened={confirmCloseOpen}
          onClose={() => setConfirmCloseOpen(false)}
          title="Discard Changes?"
          centered
          size="sm"
          zIndex={2000} 
          withCloseButton={false}
        >
          <Text size="sm" mb="lg">
            Are you sure you want to exit? All scanned data and edits will be
            lost.
          </Text>

          <Group justify="flex-end" gap="sm">
            <Button
              variant="subtle"
              color="gray"
              onClick={() => setConfirmCloseOpen(false)}
            >
              Cancel
            </Button>
            <Button
              color="red"
              onClick={() => {
                setConfirmCloseOpen(false); 
                setModalOpen(false); 
                setSubmitted(false);
                setTouchedFields({});
              }}
            >
              Yes, Exit
            </Button>
          </Group>
        </Modal>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            marginBottom: "24px",
            overflowY: "auto",
            paddingRight: "8px",
          }}
        >
          {Object.keys(editableText).map((key) => {
            const value = editableText[key];
            const hasData = value && value.toString().trim() !== "";
            const isTouched = touchedFields[key];

            // Logic for different states:
            // 1. isError: They hit confirm but forgot to click/edit this field
            const isError = submitted && hasData && !isTouched;
            // 2. shouldHighlight: It's the standard "blue" review state
            const shouldHighlight = hasData && !isTouched;

            return (
              <div key={key} style={{ marginBottom: "20px" }}>
                <label
                  style={{
                    fontWeight: "bold",
                    marginBottom: "4px",
                    display: "block",
                    color: isError
                      ? theme.colors.red[7]
                      : shouldHighlight
                        ? theme.colors.blue[7]
                        : "inherit",
                    transition: "color 0.2s ease",
                  }}
                >
                  {key.replaceAll("_", " ").toUpperCase()}
                  {isError
                    ? " (REQUIRED REVIEW)"
                    : shouldHighlight
                      ? " (Review Required)"
                      : ""}
                </label>

                <Textarea
                  value={
                    typeof value === "object"
                      ? JSON.stringify(value, null, 2)
                      : value
                  }
                  onFocus={() => {
                    setTouchedFields((prev) => ({ ...prev, [key]: true }));
                    if (showReject) setShowReject(false);
                  }}
                  onChange={(e) => {
                    setTouchedFields((prev) => ({ ...prev, [key]: true }));
                    let newValue = e.currentTarget.value;
                    try {
                      if (typeof value === "object") {
                        newValue = JSON.parse(newValue);
                      }
                    } catch {}
                    setEditableText((prev) => ({ ...prev, [key]: newValue }));
                  }}
                  autosize
                  minRows={1}
                  maxRows={10}
                  styles={{
                    input: {
                      fontSize: "16px",
                      lineHeight: 1.5,
                      resize: "none",
                      border: isError
                        ? `2px solid ${theme.colors.red[5]}`
                        : shouldHighlight
                          ? `2px solid ${theme.colors.blue[5]}`
                          : undefined,
                      backgroundColor: isError
                        ? theme.colors.red[0]
                        : shouldHighlight
                          ? theme.colors.blue[0]
                          : "inherit",
                      transition: "all 0.2s ease",
                    },
                  }}
                />
              </div>
            );
          })}
        </div>

        <div style={{ paddingTop: "20px", paddingBottom: "20px" }}>
          <Select
            label={
              <Group gap={5} mb={4}>
                <Text
                  size="sm"
                  fw={700}
                  c={submitted && !patientId ? "red.7" : "inherit"}
                >
                  SELECT PATIENT
                </Text>
                {submitted && !patientId && (
                  <Text size="xs" fw={700} c="red.7" span>
                    (REQUIRED)
                  </Text>
                )}
              </Group>
            }
            placeholder="Search for patient"
            data={patients}
            limit={10}
            searchable
            value={patientId || null}
            onChange={(val) => {
              setpatientId(val);
              if (val && submitted) setSubmitted(false);
            }}
            error={submitted && !patientId}
            radius="md"
            clearable
            mb="lg"
            styles={{
              label: { width: "100%" },
              input: {
                transition: "border 0.2s ease, background-color 0.2s ease",
                backgroundColor:
                  submitted && !patientId ? theme.colors.red[0] : "inherit",
              },
            }}
          />

          <Button
            className={classes.control}
            fullWidth
            size="lg"
            radius="xl"
            color={theme.colors.blue[6]}
            onClick={handleConfirm}
            loading={loadingConfirm}
            loaderProps={{ type: "dots" }}
            style={{
              flexShrink: 0,
              marginBottom: "25px",
            }}
          >
            Confirm
          </Button>
        </div>
      </Modal>
    </div>
  );
}
