import { Textarea, useMantineTheme, Group, Badge } from "@mantine/core";
import { useState } from "react";

import { MEDICAL_TERMS } from "../../constants/medicalTerms";

export default function OcrFields({
  editableText,
  setEditableText,
  touchedFields,
  setTouchedFields,
  submitted,
  showReject,
  setShowReject,
}) {
  const theme = useMantineTheme();
  const [activeSuggestions, setActiveSuggestions] = useState({});

  const findMatch = (fullText) => {
    if (!fullText || typeof fullText !== "string") return "";
    
    const parts = fullText.split(/[\s\n]+/);
    const lastWord = parts[parts.length - 1];

    if (lastWord.length < 2) return "";

    const match = MEDICAL_TERMS.find(term => 
      term.toLowerCase().startsWith(lastWord.toLowerCase()) && 
      term.toLowerCase() !== lastWord.toLowerCase()
    );
    
    return match || "";
  };

  const handleKeyDown = (e, key, suggestion) => {
    if (e.key === "Tab" && suggestion) {
      e.preventDefault(); 

      setEditableText((prev) => {
        const currentText = prev[key] || "";
        const parts = currentText.split(/[\s\n]+/);
        parts.pop(); 
        const newText = [...parts, suggestion].join(" ").trim() + " ";
        
        return { ...prev, [key]: newText };
      });
      
      setActiveSuggestions((prev) => ({ ...prev, [key]: "" }));
    }
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", marginBottom: "24px", overflowY: "auto", paddingRight: "8px" }}>
      {Object.keys(editableText).map((key) => {
        const value = editableText[key];
        const suggestion = activeSuggestions[key];

        const hasData = value && value.toString().trim() !== "";
        const isTouched = touchedFields[key];
        const isError = submitted && hasData && !isTouched;
        const shouldHighlight = hasData && !isTouched;

        return (
          <div key={key} style={{ marginBottom: "20px" }}>
            <Group position="apart" mb={4} align="center">
              <label style={{
                fontWeight: "bold",
                color: isError ? theme.colors.red[7] : shouldHighlight ? theme.colors.blue[7] : "inherit",
              }}>
                {key.replaceAll("_", " ").toUpperCase()}
                {isError ? " (REQUIRED REVIEW)" : shouldHighlight ? " (Review Required)" : ""}
              </label>

              {suggestion && (
                <Badge variant="filled" size="sm" color="blue" sx={{ textTransform: 'none' }}>
                  TAB to accept: {suggestion}
                </Badge>
              )}
            </Group>

            <Textarea
              value={typeof value === "object" ? JSON.stringify(value, null, 2) : value}
              onKeyDown={(e) => handleKeyDown(e, key, suggestion)}
              onFocus={() => {
                setTouchedFields((prev) => ({ ...prev, [key]: true }));
                if (showReject) setShowReject(false);
              }}
              onChange={(e) => {
                setTouchedFields((prev) => ({ ...prev, [key]: true }));
                if (showReject) setShowReject(false);

                let newValue = e.currentTarget.value;
                try {
                  if (typeof value === "object") newValue = JSON.parse(newValue);
                } catch {}

                setEditableText((prev) => ({ ...prev, [key]: newValue }));
                
                setActiveSuggestions((prev) => ({
                  ...prev,
                  [key]: findMatch(newValue)
                }));
              }}
              autosize
              minRows={1}
              maxRows={10}
              styles={{
                input: {
                  fontSize: "16px",
                  border: isError ? `2px solid ${theme.colors.red[5]}` : suggestion ? `2px solid ${theme.colors.blue[3]}` : shouldHighlight ? `2px solid ${theme.colors.blue[5]}` : undefined,
                  backgroundColor: isError ? theme.colors.red[0] : shouldHighlight ? theme.colors.blue[0] : "inherit",
                },
              }}
            />
          </div>
        );
      })}
    </div>
  );
}