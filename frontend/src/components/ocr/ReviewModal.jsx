import { Modal } from "@mantine/core";

import ConfirmExitModal  from "./ConfirmExitModal";
import OcrFields from "./OcrFields";
import PatientConfirmSection from "./PatientConfirmSection";
import classes from "./DropzoneButton.module.css";

export default function OcrReviewModal(props) {
  const { modalOpen, setModalOpen, confirmCloseOpen, setConfirmCloseOpen } =
    props;

  return (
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
      <ConfirmExitModal {...props} />

      <OcrFields {...props} />

      <PatientConfirmSection {...props} />
    </Modal>
  );
}
