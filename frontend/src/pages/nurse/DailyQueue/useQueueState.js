/**
 * useQueueState Hook
 * 
 * Custom Hook Pattern: Consolidates 15+ useState calls and side effects into
 * a single, testable state management layer.
 * - DailyQueue.jsx becomes purely presentational (what it looks like)
 * - useQueueState handles all logic (how it works)
 */

import { useState, useCallback, useMemo } from 'react';
import { queueAdapter } from './queue.adapters.js';

export const useQueueState = () => {
  // ===== UI State =====
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all');

  // ===== Check-In Modal State =====
  const [openCheckInModal, setOpenCheckInModal] = useState(false);
  const [searchingPatient, setSearchingPatient] = useState(false);
  const [patientSearchResults, setPatientSearchResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [checkInForm, setCheckInForm] = useState({
    chiefComplaint: '',
    triageNotes: '',
    priority: 'medium',
  });

  // ===== Queue & Doctor State =====
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [queueLoading, setQueueLoading] = useState(true);
  
  // ===== Busy State =====
  // Track which patient/action is loading instead of one boolean
  const [busyActions, setBusyActions] = useState({});  // e.g. { 'patient-123-assign': true }
  
  const setBusy = useCallback((key, isBusy) => {
    setBusyActions(prev => ({
      ...prev,
      [key]: isBusy,
    }));
  }, []);

  const isBusy = useCallback((key) => busyActions[key] || false, [busyActions]);

  // ===== Form & UI State =====
  const [editingPatientId, setEditingPatientId] = useState(null);  // i.e. which patient's details are being edited
  const [tagFormState, setTagFormState] = useState({});
  const [triageNotesByEntry, setTriageNotesByEntry] = useState({});

  // ===== Filtered Patients Search =====
  // Recalculate only when patients (i.e. new patient added) 
  // or searchQuery (i.e. user searches for specific patient) changes, 
  // not on every render
  const searchFilteredPatients = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    
    if (!normalizedSearch) return patients; // If search is empty, show all patients

    return patients.filter((patient) => {
      const searchableFields = [
        patient.name,
        patient.username,
        patient.reason,
        patient.assignedDoctorName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      
      // Check if any of the searchable fields contain the search query
      return searchableFields.includes(normalizedSearch);
    });
  }, [patients, searchQuery]);

  // ===== Status Groupings =====
  // Group patients by status for tab display; 
  // recalculates only when user's search filter changes
  const statusGroups = useMemo(() => {
    const checkedIn = searchFilteredPatients.filter(
      (p) => p.status === 'checked_in'
    );
    const inTriage = searchFilteredPatients.filter(
      (p) => p.status === 'in_triage'
    );
    const pending = searchFilteredPatients.filter(
      (p) => p.status === 'pending_assignment'
    );
    // Use explicit inclusion for inService to avoid capturing unexpected statuses
    const inService = searchFilteredPatients.filter(
      (p) =>
        p.status === 'assigned' ||
        p.status === 'in_service' ||
        p.status === 'awaiting_labs' ||
        p.status === 'ready_discharge'
    );

    return { checkedIn, inTriage, pending, inService };
  }, [searchFilteredPatients]);

  // ===== Filter Applied Status Groups =====
  // Returns only the groups relevant to the selected filter tab; 
  const filteredStatusGroups = useMemo(() => {
    const { checkedIn, inTriage, pending, inService } = statusGroups;

    // If filterTab is 'all', return all groups; otherwise, return only the selected group
    return {
      checkedIn: (filterTab === 'all' || filterTab === 'checked_in') ? checkedIn : [],
      inTriage: (filterTab === 'all' || filterTab === 'in_triage') ? inTriage : [],
      pending: (filterTab === 'all' || filterTab === 'unassigned') ? pending : [],
      inService: (filterTab === 'all' || filterTab === 'assigned') ? inService : [],
    };
  }, [statusGroups, filterTab]);

  // ===== Helper: Reset Check-In Modal =====
  const resetCheckInModal = useCallback(() => {
    setOpenCheckInModal(false);
    setSelectedPatient(null);
    setCheckInForm({ chiefComplaint: '', triageNotes: '', priority: 'medium' });
    setPatientSearchResults([]);
    setTagFormState({});
  }, []);

  return {
    // UI state
    searchQuery,
    setSearchQuery,
    filterTab,
    setFilterTab,

    // Check-in modal
    openCheckInModal,
    setOpenCheckInModal,
    searchingPatient,
    setSearchingPatient,
    patientSearchResults,
    setPatientSearchResults,
    selectedPatient,
    setSelectedPatient,
    checkInForm,
    setCheckInForm,
    resetCheckInModal,

    // Queue & doctors
    patients,
    setPatients,
    doctors,
    setDoctors,
    queueLoading,
    setQueueLoading,

    // Granular busy state
    setBusy,
    isBusy,

    // Form state
    editingPatientId,
    setEditingPatientId,
    tagFormState,
    setTagFormState,
    triageNotesByEntry,
    setTriageNotesByEntry,

    // Filtered state
    filteredStatusGroups,
    statusGroupCounts: {
      checkedIn: statusGroups.checkedIn.length,
      inTriage: statusGroups.inTriage.length,
      pending: statusGroups.pending.length,
      inService: statusGroups.inService.length,
    },
  };
};
