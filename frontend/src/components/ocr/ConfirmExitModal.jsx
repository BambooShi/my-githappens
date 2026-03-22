import { Modal, Text, Group, Button } from "@mantine/core";

export default function ConfirmExitModal({
  confirmCloseOpen,
  setConfirmCloseOpen,
  setModalOpen,
  setSubmitted,
  setTouchedFields,
}) {

  return (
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
        Are you sure you want to exit? All scanned data and edits will be lost.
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
  );
}