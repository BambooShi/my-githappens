import {
  Button,
  Group,
  Text,
  Loader,
  Alert,
  Select,
  useMantineTheme,
} from "@mantine/core";
import { useEffect } from "react";
import { Dropzone, MIME_TYPES } from "@mantine/dropzone";
import {
  IconCloudUpload,
  IconDownload,
  IconX,
  IconCheck,
  IconAlertCircle,
} from "@tabler/icons-react";

import classes from "./DropzoneButton.module.css";

export default function FileUploader({
  openRef,
  handleUpload,
  loading,
  fileType,
  setFileType,
  showReject,
  setShowReject,
  errorMessage,
  showSuccess,
  setShowSuccess,
  patientId,
}) {
  const theme = useMantineTheme();
  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [showSuccess, setShowSuccess]);
  return (
    <div className={classes.wrapper}>
      <Select
        label="Document type"
        placeholder="Choose a document type"
        data={["Government ID", "Medical History", "Prescription"]}
        value={fileType}
        onChange={setFileType}
        allowDeselect={false}
      />

      {showReject && (
        <Alert
          icon={<IconAlertCircle size={16} />}
          title="Upload Rejected"
          color="red"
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
          withCloseButton
          onClose={() => setShowSuccess(false)}
        >
          Successfully added note to{" "}
          {patientId ? `patient with ID ${patientId}` : "the patient"}
        </Alert>
      )}

      <Dropzone
        openRef={openRef}
        onDrop={handleUpload}
        accept={[MIME_TYPES.pdf, MIME_TYPES.png, MIME_TYPES.jpeg]}
        maxSize={30 * 1024 ** 2}
        className={classes.dropzone}
      >
        {loading ? (
          <Group justify="center">
            <Loader />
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
                <IconCloudUpload size={50} color={theme.colors.blue[6]} />
              </Dropzone.Idle>
            </Group>

            <Text ta="center" fw={700} fz="lg" mt="xl">
              <Dropzone.Accept c="blue.6">Drop files here</Dropzone.Accept>
              <Dropzone.Reject c="red.6">
                Pdf or image file less than 30mb
              </Dropzone.Reject>
              <Dropzone.Idle c="dimmed">
                Upload & Scan Handwritten Forms
              </Dropzone.Idle>
            </Text>

            <Text className={classes.description}>
              Drag & drop files here to upload. We can accept{" "}
              <i>.pdf, .png, .jpeg</i> files under 30mb.
            </Text>
          </>
        )}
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
    </div>
  );
}
