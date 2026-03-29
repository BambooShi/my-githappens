import { Select, Button, Group, Text } from "@mantine/core";
import { useMantineTheme } from "@mantine/core";

export default function PatientConfirmSection({
  patients,
  patientId,
  setpatientId,
  submitted,
  setSubmitted,
  handleConfirm,
  loadingConfirm,
}) {
  const theme = useMantineTheme();
  return (
    <div style={{ paddingTop: "10px", paddingBottom: "10px" }}>
      <Select
        label={
          <Group gap={4} mb={2}>
            <Text
              size="xs"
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
        data={patients.map((p, index) => ({
          value: `${p.value}-${index}`, 
          label: p.label,
        }))}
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
        fullWidth
        size="lg"
        radius="xl"
        color={theme.colors.blue[6]}
        onClick={handleConfirm}
        data-testid="confirm-button"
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
  );
}
