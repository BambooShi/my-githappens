import { useRef, useState } from "react";
import { uploadFile } from "../../services/api";
import FileUploader from "./FileUploader";
import PatientProfileReviewModal from "./PatientProfileReviewModal";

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
    // Validate month and day
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      const date = new Date(year, monthNum - 1, dayNum);
      // Verify the date is valid (e.g., Feb 30 would not be valid)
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
    // Check if day > 12 to determine if it's DD/MM format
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

// Maps OCR extracted fields to patient profile fields
const mapOcrDataToProfile = (ocrData, documentType) => {
  const profileData = {};

  if (documentType === "Government ID") {
    // Map government ID OCR fields to patient profile fields
    // OCR returns fields with space-separated labels like "date of birth", "physical address", "sex"
    
    // Full name or split name fields mapping
    if (ocrData["first name"]) {
      profileData.first_name = ocrData["first name"];
    } else if (ocrData["full name"]) {
      // Fallback to splitting full name if first name not available
      const nameParts = ocrData["full name"].trim().split(/\s+/);
      if (nameParts.length >= 1) {
        profileData.first_name = nameParts[0];
      }
    }
    
    if (ocrData["last name"]) {
      profileData.last_name = ocrData["last name"];
    } else if (ocrData["full name"] && !ocrData["first name"]) {
      // Fallback to splitting full name if last name not available
      const nameParts = ocrData["full name"].trim().split(/\s+/);
      if (nameParts.length >= 2) {
        profileData.last_name = nameParts.slice(1).join(" ");
      }
    }
    
    // Date of birth mapping - parse to YYYY-MM-DD format
    if (ocrData["date of birth"]) {
      const parsedDate = parseDateToISO(ocrData["date of birth"]);
      if (parsedDate) {
        profileData.date_of_birth = parsedDate;
      }
    }
    
    // Gender/Sex mapping - normalize to profile options
    if (ocrData.sex) {
      const normalizedGender = normalizeGender(ocrData.sex);
      if (normalizedGender) {
        profileData.gender = normalizedGender;
      }
    } else if (ocrData.gender) {
      const normalizedGender = normalizeGender(ocrData.gender);
      if (normalizedGender) {
        profileData.gender = normalizedGender;
      }
    }
    
    // Address mapping
    if (ocrData["physical address"]) {
      profileData.address = ocrData["physical address"];
    }
    
    // Phone number mapping - check multiple possible field names
    if (ocrData["phone number"]) {
      profileData.phone_number = ocrData["phone number"];
    } else if (ocrData.phone) {
      profileData.phone_number = ocrData.phone;
    }
    
    // Weight mapping
    if (ocrData.weight) {
      profileData.weight_kg = ocrData.weight;
    }
    
    // Height mapping
    if (ocrData.height) {
      profileData.height_cm = ocrData.height;
    }
  }

  return profileData;
};

export default function PatientProfileDocUpload({ onFieldsExtracted }) {
  const openRef = useRef();

  const [modalOpen, setModalOpen] = useState(false);
  const [editableText, setEditableText] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingConfirm, setLoadingConfirm] = useState(false);

  const [showSuccess, setShowSuccess] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [fileType, setFileType] = useState("Government ID");
  const [touchedFields, setTouchedFields] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  const handleUpload = async (files) => {
    try {
      if (!fileType) {
        setShowReject(true);
        setErrorMessage("File Type has not been selected yet");
        return;
      }

      setLoading(true);

      const response = await uploadFile(files[0], fileType);

      setSubmitted(false);
      setTouchedFields({});
      setEditableText(response.data.text);
      setModalOpen(true);
    } catch (error) {
      console.log("Upload failed", error);
      setShowReject(true);
      setErrorMessage("Failed to upload file. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    setSubmitted(true);

    // Check if all user-editable fields (those shown in the modal) with data have been reviewed (touched)
    // Only validate fields that are in PROFILE_FIELDS_MAP or uncategorized
    const fieldsRequiringReview = Object.keys(editableText).filter(key => {
      // Skip fields not shown to user
      if (!PROFILE_FIELDS_MAP[key] && key !== "uncategorized") {
        return false;
      }
      
      // Special case: if "full name" exists but has been split into first/last name, 
      // check if those split fields have been touched instead
      if (key === "full name") {
        const hasFullNameData = editableText["full name"] && editableText["full name"].toString().trim() !== "";
        if (hasFullNameData) {
          const firstNameTouched = touchedFields["first name"];
          const lastNameTouched = touchedFields["last name"];
          // If either the split fields are touched, or the full name itself, consider it reviewed
          return !firstNameTouched && !lastNameTouched && !touchedFields["full name"];
        }
        return false;
      }
      
      const value = editableText[key];
      const hasData = value && value.toString().trim() !== "";
      const isTouched = touchedFields[key];
      return hasData && !isTouched;
    });

    if (fieldsRequiringReview.length > 0) {
      setErrorMessage(`Please review all marked fields: ${fieldsRequiringReview.map(f => f.toUpperCase()).join(", ")}`);
      setShowReject(true);
      return;
    }

    // Map OCR data to patient profile fields
    const profileFieldUpdates = mapOcrDataToProfile(editableText, "Government ID");

    if (Object.keys(profileFieldUpdates).length === 0) {
      setErrorMessage("No valid profile fields could be extracted from the document.");
      setShowReject(true);
      return;
    }

    setLoadingConfirm(true);

    try {
      // Call the callback with the extracted and mapped data
      if (onFieldsExtracted) {
        onFieldsExtracted(profileFieldUpdates);
      }

      setShowSuccess(true);
      setModalOpen(false);
      setEditableText({});
      setFileType("Government ID");
    } catch (error) {
      console.error("Error processing extracted data:", error);
      setErrorMessage("Failed to apply extracted information.");
      setShowReject(true);
    } finally {
      setLoadingConfirm(false);
    }
  };

  return (
    <>
      <FileUploader
        openRef={openRef}
        handleUpload={handleUpload}
        loading={loading}
        fileType={fileType}
        setFileType={setFileType}
        showReject={showReject}
        setShowReject={setShowReject}
        errorMessage={errorMessage}
        showSuccess={showSuccess}
        setShowSuccess={setShowSuccess}
        documentTypes={["Government ID"]}
        isPatientProfile={true}
      />

      <PatientProfileReviewModal
        modalOpen={modalOpen}
        setModalOpen={setModalOpen}
        editableText={editableText}
        setEditableText={setEditableText}
        touchedFields={touchedFields}
        setTouchedFields={setTouchedFields}
        submitted={submitted}
        handleConfirm={handleConfirm}
        loadingConfirm={loadingConfirm}
        confirmCloseOpen={confirmCloseOpen}
        setConfirmCloseOpen={setConfirmCloseOpen}
        fileType={fileType}
      />
    </>
  );
}
