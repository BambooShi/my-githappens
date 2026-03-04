import { useRef, useState } from "react";
import { IconCloudUpload, IconDownload, IconX, IconCheck, IconAlertCircle } from "@tabler/icons-react";
import {
  Button,
  Group,
  Text,
  useMantineTheme,
  Modal,
  Textarea,
  Loader,
  Alert,
} from "@mantine/core";
import { Dropzone, MIME_TYPES } from "@mantine/dropzone";

import classes from "./DropzoneButton.module.css";
import { uploadFile } from "../../services/api";

export function DropzoneButton() {
  const theme = useMantineTheme();
  const openRef = useRef();

  const [modalOpen, setModalOpen] = useState(false);
  const [editableText, setEditableText] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleUpload = async (files) => {
    try {
      setLoading(true);
      const response = await uploadFile(files[0]);
      console.log("Upload success: ", response.data);

      // Open modal
      setEditableText(response.data.text);
      setModalOpen(true);
    } catch (error) {
      console.log("Upload failed: ", error);
    } finally {
      setLoading(false);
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

  const handleConfirm = () => {
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);

    setModalOpen(false);
  };

  return (
    <div className={classes.wrapper}>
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
          Successfully added note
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
          }}
        >
          <Textarea
            value={editableText}
            onChange={(e) => setEditableText(e.currentTarget.value)}
            styles={{
              root: { flex: 1, display: "flex", flexDirection: "column" },
              wrapper: { flex: 1 },
              input: {
                height: "100%",
                fontSize: "18px",
                lineHeight: 1.5,
              },
            }}
          />
        </div>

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
      </Modal>
    </div>
  );
}
