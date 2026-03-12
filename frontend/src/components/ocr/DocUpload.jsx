import { useRef, useState } from "react";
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
import { uploadFile, uploadOcr } from "../../services/api";

export function DropzoneButton() {
  const theme = useMantineTheme();
  const openRef = useRef();

  const [modalOpen, setModalOpen] = useState(false);
  const [editableText, setEditableText] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fileType, setFileType] = useState("");
  const [patientId, setpatientId] = useState("");

  const handleUpload = async (files) => {
    try {
      if (fileType == "") {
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
      //console.log("Upload success: ", response.data);

      // Open modal
      setEditableText(response.data.text);
      setModalOpen(true);
    } catch (error) {
      console.log("Upload failed: ", error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
    setModalOpen(false);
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
        onClose={() => setModalOpen(false)}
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
          {Object.keys(editableText).map((key) => (
            <div key={key} style={{ marginBottom: "20px" }}>
              <label
                style={{
                  fontWeight: "bold",
                  marginBottom: "4px",
                  display: "block",
                }}
              >
                {key.replaceAll("_", " ").toUpperCase()}
              </label>

              <Textarea
                value={
                  typeof editableText[key] === "object"
                    ? JSON.stringify(editableText[key], null, 2)
                    : editableText[key]
                }
                onChange={(e) => {
                  let newValue = e.currentTarget.value;
                  try {
                    if (typeof editableText[key] === "object") {
                      newValue = JSON.parse(newValue);
                    }
                  } catch {}

                  setEditableText((prev) => ({
                    ...prev,
                    [key]: newValue,
                  }));
                }}
                autosize
                minRows={1}
                maxRows={10}
                styles={{
                  root: { display: "flex", flexDirection: "column" },
                  wrapper: {},
                  input: {
                    fontSize: "16px",
                    lineHeight: 1.5,
                    resize: "none",
                  },
                }}
              />
            </div>
          ))}
        </div>

        <div style={{ paddingTop: "20px", paddingBottom: "20px" }}>
          <Select
            label="Select Patient to save to"
            placeholder="Search patient by name/id"
            data={["name1", "name2", "name3"]}
            radius="md"
            size="md"
            value={patientId}
            onChange={setpatientId}
            style={{ marginBottom: "24px" }}
            classNames={{
              input: classes.darkSelectInput,
              dropdown: classes.darkSelectDropdown,
              option: classes.darkSelectOption,
            }}
          />

          <Button
            className={classes.control}
            fullWidth
            size="lg"
            radius="xl"
            color={theme.colors.blue[6]}
            onClick={handleConfirm}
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
