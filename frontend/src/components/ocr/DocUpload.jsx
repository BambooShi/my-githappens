import { useRef, useState, useEffect } from "react";
import { uploadFile, uploadOcr, fetchPatients } from "../../services/api";

import FileUploader from "./FileUploader";
import ReviewModal from "./ReviewModal";

export default function DocUpload() {
  const openRef = useRef();

  const [modalOpen, setModalOpen] = useState(false);
  const [editableText, setEditableText] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingConfirm, setLoadingConfirm] = useState(false);

  const [showSuccess, setShowSuccess] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [fileType, setFileType] = useState("");
  const [patientId, setpatientId] = useState("");
  const [patients, setPatients] = useState([]);

  const [touchedFields, setTouchedFields] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  useEffect(() => {
    const getPatients = async () => {
      setLoading(true);
      try {
        const data = await fetchPatients("");
        setPatients(Array.isArray(data) ? data : []);
      } catch (error) {
        setPatients([]);
      } finally {
        setLoading(false);
      }
    };

    getPatients();
  }, []);

  useEffect(() => {
    if (showReject) {
      const timer = setTimeout(() => {
        setShowReject(false);
      }, 2500); 

      return () => clearTimeout(timer);
    }
  }, [showReject, setShowReject]);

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
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setSubmitted(true);

    if (!patientId) {
      setErrorMessage("Please select a patient before confirming.");
      setShowReject(true);
      return;
    }

    setLoadingConfirm(true);

    try {
      const payload = {
        patient_id: parseInt(patientId, 10),
        document_type: fileType,
        ocr_results: editableText,
      };

      await uploadOcr(payload);

      setShowSuccess(true);
      setModalOpen(false);
      setpatientId(null);
      setEditableText({});
    } catch (error) {
      setErrorMessage("Failed to save to database.");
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
        patientId={patientId}
      />

      <ReviewModal
        modalOpen={modalOpen}
        setModalOpen={setModalOpen}
        editableText={editableText}
        setEditableText={setEditableText}
        touchedFields={touchedFields}
        setTouchedFields={setTouchedFields}
        submitted={submitted}
        patients={patients}
        patientId={patientId}
        setpatientId={setpatientId}
        handleConfirm={handleConfirm}
        loadingConfirm={loadingConfirm}
        confirmCloseOpen={confirmCloseOpen}
        setConfirmCloseOpen={setConfirmCloseOpen}
      />
    </>
  );
}