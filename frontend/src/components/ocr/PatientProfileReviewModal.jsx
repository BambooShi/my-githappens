import { Modal, Stack, Text, Group, Button, Loader, Alert, Badge } from "@mantine/core";
import { IconAlertCircle, IconCheck } from "@tabler/icons-react";
import OcrFields from "./OcrFields";
import classes from "./DropzoneButton.module.css";

// Helper function to parse date from various formats to YYYY-MM-DD
const parseDateToISO = (dateString) => {
  if (!dateString) return null;
  
  const input = dateString.trim();
  
  // Remove common prefixes/suffixes
  let cleaned = input.replace(/^(DOB|DATE OF BIRTH|DOB:|DATE OF BIRTH:)\s*/i, '')
                      .replace(/\s*(END|EXP|EXPIRES).*$/i, '')
                      .trim();
  
  // Try MM/DD/YYYY or M/D/YYYY
  let match = cleaned.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) {
    const [, month, day, year] = match;
    const monthNum = parseInt(month);
    const dayNum = parseInt(day);
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      const date = new Date(year, monthNum - 1, dayNum);
      if (date.getMonth() === monthNum - 1 && date.getDate() === dayNum) {
        return date.toISOString().split('T')[0];
      }
    }
  }
  
  // Try MMDDYYYY (common on driver's licenses)
  match = cleaned.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (match) {
    const [, month, day, year] = match;
    const monthNum = parseInt(month);
    const dayNum = parseInt(day);
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      const date = new Date(year, monthNum - 1, dayNum);
      if (date.getMonth() === monthNum - 1 && date.getDate() === dayNum) {
        return date.toISOString().split('T')[0];
      }
    }
  }
  
  // Try YYYY-MM-DD
  match = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [, year, month, day] = match;
    const monthNum = parseInt(month);
    const dayNum = parseInt(day);
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      const date = new Date(year, monthNum - 1, dayNum);
      if (date.getMonth() === monthNum - 1 && date.getDate() === dayNum) {
        return date.toISOString().split('T')[0];
      }
    }
  }
  
  // Try DD/MM/YYYY (less common but possible)
  match = cleaned.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) {
    const [, day, month, year] = match;
    const dayNum = parseInt(day);
    const monthNum = parseInt(month);
    if (dayNum > 12 && monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      const date = new Date(year, monthNum - 1, dayNum);
      if (date.getMonth() === monthNum - 1 && date.getDate() === dayNum) {
        return date.toISOString().split('T')[0];
      }
    }
  }
  
  // Try parsing month names (JAN, FEB, etc.)
  const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const monthPattern = monthNames.join('|');
  match = cleaned.match(new RegExp(`^(\\d{1,2})\\s+(${monthPattern})\\s+(\\d{4})$`, 'i'));
  if (match) {
    const [, day, monthStr, year] = match;
    const monthNum = monthNames.findIndex(m => m === monthStr.toUpperCase()) + 1;
    const dayNum = parseInt(day);
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      const date = new Date(year, monthNum - 1, dayNum);
      if (date.getMonth() === monthNum - 1 && date.getDate() === dayNum) {
        return date.toISOString().split('T')[0];
      }
    }
  }
  
  // Last resort: try JavaScript Date parsing
  try {
    const date = new Date(cleaned);
    if (!isNaN(date.getTime()) && date.getFullYear() >= 1900 && date.getFullYear() <= 2026) {
      return date.toISOString().split('T')[0];
    }
  } catch (e) {
    // Continue to null return
  }
  
  return null;
};

// Helper function to normalize gender/sex to profile options
const normalizeGender = (genderString) => {
  if (!genderString) return null;
  
  const normalized = genderString.toLowerCase().trim();
  
  // Remove "sex" prefix if present (common on IDs: "SEX F" → "F")
  const cleaned = normalized.replace(/^sex\s+/, '').trim();
  
  if (cleaned === 'm' || cleaned === 'male' || cleaned.includes('male')) {
    return 'male';
  } else if (cleaned === 'f' || cleaned === 'female' || cleaned.includes('female')) {
    return 'female';
  } else if (cleaned === 'o' || cleaned === 'other') {
    return 'other';
  } else if (cleaned.includes('prefer')) {
    return 'prefer not to say';
  }
  
  return null;
};

// Define which OCR fields are used for profile auto-fill
const PROFILE_FIELDS_MAP = {
  "full name": "Full Name",
  "first name": "First Name",
  "last name": "Last Name",
  "date of birth": "Date of Birth",
  "sex": "Gender",
  "gender": "Gender",
  "phone number": "Phone Number",
  "phone": "Phone Number",
  "physical address": "Residential Address",
  "address": "Residential Address",
  "weight": "Weight",
  "height": "Height",
};

export default function PatientProfileReviewModal({
  modalOpen,
  setModalOpen,
  editableText,
  setEditableText,
  confirmCloseOpen,
  setConfirmCloseOpen,
  submitted,
  touchedFields,
  setTouchedFields,
  handleConfirm,
  loadingConfirm,
  fileType,
}) {
  // Filter editable text to only show profile-related fields (strict matching)
  let filteredEditableText = Object.keys(editableText).reduce((acc, key) => {
    if (PROFILE_FIELDS_MAP[key]) {
      acc[key] = editableText[key];
    }
    return acc;
  }, {});

  // Split "full name" into "first name" and "last name" for display
  if (filteredEditableText["full name"]) {
    const fullName = filteredEditableText["full name"];
    const nameParts = fullName.trim().split(/\s+/);
    
    delete filteredEditableText["full name"];
    
    if (nameParts.length >= 1) {
      filteredEditableText["first name"] = nameParts[0];
    }
    if (nameParts.length >= 2) {
      filteredEditableText["last name"] = nameParts.slice(1).join(" ");
    }
  }

  // Reorder fields: move first name and last name to the top
  const reorderedFilteredText = {};
  if (filteredEditableText["first name"]) {
    reorderedFilteredText["first name"] = filteredEditableText["first name"];
    delete filteredEditableText["first name"];
  }
  if (filteredEditableText["last name"]) {
    reorderedFilteredText["last name"] = filteredEditableText["last name"];
    delete filteredEditableText["last name"];
  }
  Object.assign(reorderedFilteredText, filteredEditableText);
  filteredEditableText = reorderedFilteredText;

  // Create filtered editable text for OcrFields - include profile fields + uncategorized
  const filteredEditableTextForEditing = Object.keys(editableText).reduce((acc, key) => {
    if (PROFILE_FIELDS_MAP[key] || key === "uncategorized") {
      acc[key] = editableText[key];
    }
    return acc;
  }, {});

  // Split "full name" into "first name" and "last name" in the editing version too
  if (filteredEditableTextForEditing["full name"]) {
    const fullName = filteredEditableTextForEditing["full name"];
    const nameParts = fullName.trim().split(/\s+/);
    
    delete filteredEditableTextForEditing["full name"];
    
    if (nameParts.length >= 1) {
      filteredEditableTextForEditing["first name"] = nameParts[0];
    }
    if (nameParts.length >= 2) {
      filteredEditableTextForEditing["last name"] = nameParts.slice(1).join(" ");
    }
  }

  // Reorder fields in editing version too: move first name and last name to the top
  const reorderedFilteredTextForEditing = {};
  if (filteredEditableTextForEditing["first name"]) {
    reorderedFilteredTextForEditing["first name"] = filteredEditableTextForEditing["first name"];
    delete filteredEditableTextForEditing["first name"];
  }
  if (filteredEditableTextForEditing["last name"]) {
    reorderedFilteredTextForEditing["last name"] = filteredEditableTextForEditing["last name"];
    delete filteredEditableTextForEditing["last name"];
  }
  Object.assign(reorderedFilteredTextForEditing, filteredEditableTextForEditing);
  const finalFilteredEditableTextForEditing = reorderedFilteredTextForEditing;

  // Check for fields that require review (have data but haven't been touched)
  const untouchedFieldsWithData = Object.keys(finalFilteredEditableTextForEditing).filter(key => {
    const value = finalFilteredEditableTextForEditing[key];
    const hasData = value && value.toString().trim() !== "";
    const isTouched = touchedFields[key];
    return hasData && !isTouched;
  });

  const canApply = Object.keys(filteredEditableText).length > 0 && untouchedFieldsWithData.length === 0;

  const hasProfileFields = Object.keys(filteredEditableText).length > 0;

  return (
    <>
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
              setEditableText({});
            }}
          >
            Yes, Exit
          </Button>
        </Group>
      </Modal>

      {/* Main Review Modal */}
      <Modal
        opened={modalOpen}
        onClose={() => setConfirmCloseOpen(true)}
        title="Review Document Information"
        size="lg"
        classNames={{
          content: classes.darkModalContent,
          header: classes.darkModalHeader,
          title: classes.darkModalTitle,
          body: classes.darkModalBody,
        }}
        styles={{
          content: {
            maxWidth: "700px",
            height: "auto",
            maxHeight: "80vh",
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
        <Stack spacing="md" style={{ flex: 1, overflowY: "auto" }}>
        {/* Info Alert */}
        <Alert icon={<IconAlertCircle size={16} />} title="Profile Information" color="blue">
          The following information will be automatically filled into your profile:
        </Alert>

        {/* Profile Fields to be Auto-filled */}
        {hasProfileFields ? (
          <Stack spacing="sm">
            <Text size="sm" weight={500} color="dimmed">
              Fields from your document ({fileType === "id" ? "Government ID" : "Document"}):
            </Text>
            <div
              style={{
                backgroundColor: "#f8f9fa",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #e9ecef",
              }}
            >
              {Object.entries(filteredEditableText).map(([key, value]) => {
                let displayValue = typeof value === "object" ? JSON.stringify(value) : value;
                let parsedValue = null;
                let showParsed = false;
                
                // Parse and show formatted values for special fields
                if (key === "date of birth") {
                  parsedValue = parseDateToISO(value);
                  showParsed = parsedValue && parsedValue !== value;
                } else if (key === "sex" || key === "gender") {
                  parsedValue = normalizeGender(value);
                  showParsed = parsedValue && parsedValue !== value;
                }
                
                return (
                  <Group key={key} position="apart" py="xs" align="flex-start">
                    <Text size="sm" weight={500}>
                      {PROFILE_FIELDS_MAP[key] || key.replaceAll("_", " ").toUpperCase()}:
                    </Text>
                    <Stack gap="xs" align="flex-end">
                      <Group gap="xs">
                        <Text size="sm" color="blue" weight={600}>
                          {displayValue}
                        </Text>
                        {showParsed && (
                          <Badge size="sm" color="green" variant="light">
                            → {parsedValue}
                          </Badge>
                        )}
                      </Group>
                      {showParsed && (
                        <Text size="xs" color="dimmed" style={{ fontStyle: 'italic' }}>
                          Will be applied as: {parsedValue}
                        </Text>
                      )}
                    </Stack>
                  </Group>
                );
              })}
            </div>
          </Stack>
        ) : (
          <Alert icon={<IconAlertCircle size={16} />} title="No Profile Fields Found" color="yellow">
            No profile-related information could be extracted from this document.
          </Alert>
        )}

        {/* Editable OCR Fields */}
        <div>
          <Text size="sm" weight={500} mb="xs" color="dimmed">
            Edit extracted information if needed (medical term autocomplete available):
          </Text>
          <OcrFields
            editableText={finalFilteredEditableTextForEditing}
            setEditableText={setEditableText}
            touchedFields={touchedFields}
            setTouchedFields={setTouchedFields}
            submitted={submitted}
          />
        </div>

        {/* Confirm Button */}
        <Group position="right" mt="xl">
          <Button
            variant="outline"
            onClick={() => setConfirmCloseOpen(true)}
            disabled={loadingConfirm}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            loading={loadingConfirm}
            disabled={!canApply}
            title={untouchedFieldsWithData.length > 0 ? `Please review: ${untouchedFieldsWithData.map(f => f.toUpperCase()).join(", ")}` : ""}
            leftIcon={<IconCheck size={16} />}
          >
            {loadingConfirm ? "Applying..." : "Apply to Profile"}
          </Button>
        </Group>
      </Stack>
      </Modal>
    </>
  );
}
