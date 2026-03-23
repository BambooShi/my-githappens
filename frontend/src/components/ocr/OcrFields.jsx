import { Textarea, useMantineTheme} from "@mantine/core";

export default function OcrFields({
  editableText,
  setEditableText,
  touchedFields,
  setTouchedFields,
  submitted,
  showReject,
  setShowReject
}) {
  const theme = useMantineTheme();

  return (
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

        const isError = submitted && hasData && !isTouched;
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

                setEditableText((prev) => ({
                  ...prev,
                  [key]: newValue,
                }));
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
  );
}