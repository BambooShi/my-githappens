import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import Cookies from 'js-cookie';
import { searchPatients } from '../../../services/patientService.js';
import { 
    Stack, Title, Text, TextInput, Textarea, 
    Button, Select, Loader, Alert, Container, Paper, Group, Divider, Tabs
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import PatientProfileDocUpload from '../../../components/ocr/PatientProfileDocUpload';

import styles from './PatientProfile.module.css';

const INITIALPATIENT = {
    date_of_birth: '',
    first_name: '',
    last_name: '',
    weight_kg: '',
    height_cm: '',
    gender: '',
    address: '',
    phone_number: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    allergies: 'None'
};

const splitName = (fullName = '') => {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return { first_name: '', last_name: '' };
    if (parts.length === 1) return { first_name: parts[0], last_name: '' };
    return {
        first_name: parts[0],
        last_name: parts.slice(1).join(' '),
    };
};
import {getUserLoginStatus} from '../../../services/api';
import { getPatientProfile, createPatient, updatePatient } from '../../../services/patientService';

export default function PatientProfilePage({ patientIdOverride = null }) {
    // Data State
    const [patient, setPatient] = useState(INITIALPATIENT);

    const { doc_patient_id } = useParams();
    const location = useLocation();
    const resolvedPatientId = patientIdOverride ?? doc_patient_id;

    const [patient_username, setPatientUsername] = useState(''); // for nurse to input which patient's profile to view/edit
    const [patientSearchResults, setPatientSearchResults] = useState([]);
    const [searchingPatient, setSearchingPatient] = useState(false);
    
    const [userId, setUserId] = useState(null);
    const userRole = Cookies.get('userRole'); // Get user role from cookies
    
    // UI State
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isCreateMode, setIsCreateMode] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    const extractList = (payload) => {
        if (Array.isArray(payload)) return payload;
        if (Array.isArray(payload?.results)) return payload.results;
        return [];
    };

    const mapPatientSearchResult = (result) => ({
        id: result.id,
        user: result.user,
        name: result.patient_name || `${result.first_name || ''} ${result.last_name || ''}`.trim() || 'Unknown Patient',
        username: result.patient_username || result.username || '',
        mrn: result.medical_record_number || 'No MRN',
        age: result.age,
        firstName: result.first_name || '',
        lastName: result.last_name || '',
        hasProfile: typeof result.has_profile === 'boolean' ? result.has_profile : true,
    });

    const applyMissingProfileState = (selectedPatient = {}, customMessage) => {
        const fallbackName = splitName(selectedPatient.name || location?.state?.selectedPatientName || '');
        setPatient({
            ...INITIALPATIENT,
            first_name: selectedPatient.firstName || fallbackName.first_name,
            last_name: selectedPatient.lastName || fallbackName.last_name,
            medical_record_number: '',
        });
        setIsCreateMode(true);
        setIsEditing(false);
        setError(customMessage || 'Patient profile does not yet exist. You can create a new profile for this user.');
    };

    const fetchInitialData = async () => {
            try {
                // If user is a patient, load their own profile automatically
                if (userRole === 'patient') {
                    const userRes = await getUserLoginStatus();
                    const myId = userRes.data.user_id;
                    setUserId(myId);
                    await fetchProfile(myId);
                } else if (userRole === 'nurse') {
                    // If nurse navigates from patient directory, auto-open selected profile.
                    if (doc_patient_id) {
                        setUserId(doc_patient_id);
                        await fetchProfile(doc_patient_id);
                    } else if (location?.state?.selectedPatientUserId) {
                        setUserId(location.state.selectedPatientUserId);
                        await fetchProfile(location.state.selectedPatientUserId);
                    } else {
                        // Otherwise wait for nurse to search/select a patient.
                        setLoading(false);
                    }
                } else {
                    // if doctor, they should only access specific patient profile
                    if (!resolvedPatientId) {
                        throw new Error('No patient ID available for doctor view.');
                    }
                    setUserId(resolvedPatientId);
                    await fetchProfile(resolvedPatientId);
                }
            } catch (err) {
                setError("Failed to initialize: " + err.message);
                setLoading(false);
            }
        };

    useEffect(() => {
        fetchInitialData();
    }, [resolvedPatientId]);

    const fetchProfile = async (id, shouldResetEditMode = true) => {
        try {
            const profileRes = await getPatientProfile(id);
            setPatient(profileRes.data);
            setIsCreateMode(false);

            // only reset editing if requested
            if (shouldResetEditMode) setIsEditing(false);
        } catch (err) {
            if (!patient.medical_record_number) {
                setIsCreateMode(true);
            }
            if (err.response && err.response.status === 404 && userRole === 'patient') {
                // new patient profile -- read from user object
                const userRes = await getUserLoginStatus();

                // Reset form for creation but keep names if available
                setPatient({ ...INITIALPATIENT, first_name: userRes.data.first_name, last_name: userRes.data.last_name, medical_record_number: '' });
            } else if (err.response && err.response.status === 404 && (userRole === 'nurse' || userRole === 'doctor')) {
                applyMissingProfileState({}, 'Patient profile does not yet exist. You can create a new profile for this user.');
            } else {
                throw err;
            }
        } finally {
            setLoading(false);
        }
    };

    // Find patients by username or MRN for nurse searching patients to view/edit
    const handleSearchPatient = async (query) => {
        setPatientUsername(query);
        setError(null);

        if (!query || query.trim().length < 1) {
            setPatientSearchResults([]);
            return;
        }

        setSearchingPatient(true);
        try {
            const response = await searchPatients(query.trim());
            const results = extractList(response.data).map(mapPatientSearchResult);
            setPatientSearchResults(results);
        } catch (err) {
            setPatientSearchResults([]);
            setError('Failed to search patients. Please try again.');
        } finally {
            setSearchingPatient(false);
        }
    };

    const handleSelectPatient = async (selectedPatient) => {
        setLoading(true);
        setError(null);
        setPatientSearchResults([]);
        setPatientUsername(selectedPatient.username || selectedPatient.name || '');

        try {
            const selectedUserId = selectedPatient.user || selectedPatient.id;
            setUserId(selectedUserId);

            if (selectedPatient.hasProfile === false) {
                applyMissingProfileState(selectedPatient);
                setLoading(false);
                return;
            }

            await fetchProfile(selectedUserId);
        } catch (err) {
            if (err.response && err.response.status === 404) {
                applyMissingProfileState(selectedPatient);
            } else {
                setError("Patient user not found. Ensure the username is correct and registered.");
            }
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const name = e.target.name;
        const value = e.target.value;
        setPatient(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = (name, value) => {
        setPatient(prev => ({ ...prev, [name]: value }));
    };

    const handleFieldsExtracted = (extractedFields) => {
        // Auto-fill patient form with extracted fields
        setPatient(prev => ({
            ...prev,
            ...extractedFields,
        }));
        
        notifications.show({
            title: 'Profile fields updated!',
            message: 'Information from your document has been applied to your profile.',
            color: 'green',
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (isCreateMode) {
                // Both Nurse and Patient use POST to create, sending the target userId
                await createPatient({ ...patient, user: userId });
                setIsCreateMode(false);
            } else {
                await updatePatient(userId, patient);
                setIsEditing(false);
            }
            notifications.show({
                title: 'Saved successfully!',
                message: 'Profile saved successfully!.'
            });
            setError(null); // Clear any previous errors
            // Refresh data to show auto-generated MRN
            await fetchProfile(userId);
        } catch (err) {
            setError("Save failed: " + JSON.stringify(err.response?.data || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Container mt="xl" style={{ textAlign: 'center' }}><Loader size="xl" /></Container>;

    return (
        <Container size="sm" py="xl">
            <Paper shadow="xs" p="xl" withBorder>
                <Stack spacing="md">
                    <Title order={1} align="center">
                        {isCreateMode ? "Create Patient Profile" : (userRole === 'nurse' || userRole === 'doctor' ? "Patient Profile" : "Your Medical Profile")}
                    </Title>

                    {error && (
                        <Alert 
                            color="red" 
                            title="Error" 
                            withCloseButton 
                            onClose={() => setError(null)}
                            onMount={() => {
                                const timer = setTimeout(() => setError(null), 5000);
                                return () => clearTimeout(timer);
                            }}
                        >
                            {error}
                        </Alert>
                    )}

                    {/* Nurse Search Bar */}
                    {userRole === 'nurse' && !userId && (
                        <Paper withBorder p="md" mb="md" bg="gray.0">
                            <Text weight={500} mb="xs" align="center">Step 1: Locate Patient Account</Text>
                            <Stack gap="xs">
                                <TextInput 
                                    label="Enter Patient Username, Fullname, or MRN" 
                                    placeholder="e.g. John Doe or MRN12345" 
                                    value={patient_username}
                                    onChange={(e) => handleSearchPatient(e.currentTarget.value)}
                                    style={{ flex: 1 }}
                                    rightSection={searchingPatient ? <Loader size="xs" /> : null}
                                />
                                {patientSearchResults.length > 0 && (
                                    <Stack gap="xs">
                                        {patientSearchResults.map((result) => (
                                            <Paper
                                                key={`${result.id}-${result.username}`}
                                                p="sm"
                                                radius="md"
                                                withBorder
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => handleSelectPatient(result)}
                                            >
                                                <Group justify="space-between">
                                                    <Stack gap={0}>
                                                        <Text fw={600} size="sm">{result.name}</Text>
                                                        <Text size="xs" c="dimmed">
                                                            {result.username || 'unknown'} • {result.mrn || 'No MRN'}
                                                        </Text>
                                                    </Stack>
                                                </Group>
                                            </Paper>
                                        ))}
                                    </Stack>
                                )}
                            </Stack>
                        </Paper>
                    )}

                    {(userId) && (
                        <form onSubmit={handleSubmit}>
                            <Stack spacing="sm">
                                {/* Digitization Hub - Only for patients creating profile */}
                                {isCreateMode && userRole === 'patient' && (
                                    <>
                                        <Paper withBorder p="md" mb="lg" bg="blue.0">
                                            <Stack spacing="md">
                                                <Stack spacing="xs">
                                                    <Text weight={700} size="md" color="blue.9">
                                                        Digitize Your Information
                                                    </Text>
                                                    <Text size="sm" color="dimmed">
                                                        Upload a government-issued ID document to automatically fill in your profile information. 
                                                        No document? No problem - you can fill in your information manually below.
                                                    </Text>
                                                </Stack>
                                                <PatientProfileDocUpload onFieldsExtracted={handleFieldsExtracted} />
                                            </Stack>
                                        </Paper>
                                        <Divider my="md" label="OR FILL MANUALLY" labelPosition="center" />
                                    </>
                                )}

                                <Text weight={700} size="lg" mt="md">Identification</Text>
                                <TextInput
                                    label="Medical Record Number (MRN)"
                                    value={patient.medical_record_number || 'Auto-generated on create'}
                                    readOnly
                                    variant="filled"
                                />

                                <Group grow>
                                    <TextInput
                                        label="First Name"
                                        name="first_name"
                                        value={patient.first_name || ''}
                                        onChange={handleChange}
                                        readOnly={!isCreateMode && !isEditing}
                                        required
                                    />
                                    <TextInput
                                        label="Last Name"
                                        name="last_name"
                                        value={patient.last_name || ''}
                                        onChange={handleChange}
                                        readOnly={!isCreateMode && !isEditing}
                                        required
                                    />
                                </Group>

                                <Text weight={700} size="lg" mt="md">Demographics</Text>
                                <Group grow>
                                    <TextInput
                                        type="date"
                                        label="Date of Birth"
                                        name="date_of_birth"
                                        value={patient.date_of_birth || ''}
                                        onChange={handleChange}
                                        readOnly={!isCreateMode && !isEditing}
                                        max={new Date().toISOString().split('T')[0]}
                                        required
                                    />
                                    <Select
                                        label="Gender"
                                        placeholder="Select gender"
                                        data={['male', 'female', 'other', 'prefer not to say']}
                                        value={patient.gender}
                                        onChange={(val) => handleSelectChange('gender', val)}
                                        disabled={!isCreateMode && !isEditing}
                                        classNames={{
                                            input: styles.selectGenderInput,
                                            dropdown: styles.selectGenderDropdown,
                                            option: styles.selectGenderOption,
                                        }}
                                        required
                                    />
                                </Group>

                                <TextInput
                                    label="Phone Number"
                                    name="phone_number"
                                    value={patient.phone_number || ''}
                                    onChange={handleChange}
                                    readOnly={!isCreateMode && !isEditing}
                                />

                                <Textarea
                                    label="Residential Address"
                                    name="address"
                                    value={patient.address || ''}
                                    onChange={handleChange}
                                    readOnly={!isCreateMode && !isEditing}
                                />

                                <Text weight={700} size="lg" mt="md">Physical Attributes</Text>
                                <Group grow>
                                    <TextInput
                                        label="Weight (kg)"
                                        name="weight_kg"
                                        type="number"
                                        step="0.1"
                                        value={patient.weight_kg || ''}
                                        onChange={handleChange}
                                        readOnly={!isCreateMode && !isEditing}
                                    />
                                    <TextInput
                                        label="Height (cm)"
                                        name="height_cm"
                                        type="number"
                                        value={patient.height_cm || ''}
                                        onChange={handleChange}
                                        readOnly={!isCreateMode && !isEditing}
                                    />
                                </Group>

                                <Text weight={700} size="lg" mt="md">Medical History</Text>
                                <Textarea
                                    label="Known Allergies"
                                    name="allergies"
                                    value={patient.allergies || ''}
                                    onChange={handleChange}
                                    readOnly={!isCreateMode && !isEditing}
                                />
                                <Textarea
                                    label="Past Medical History"
                                    name="past_medical_history"
                                    value={patient.past_medical_history || ''}
                                    onChange={handleChange}
                                    readOnly={!isCreateMode && !isEditing}
                                />

                                <div style={{ marginTop: '20px' }}>
                                    {isCreateMode ? (
                                        <Button type="submit" fullWidth color="blue">Create Profile</Button>
                                    ) : isEditing ? (
                                        <Group grow>
                                            <Button type="submit" color="green">Save Changes</Button>
                                            <Button type="button" variant="outline" color="gray" onClick={() => setIsEditing(false)}>Cancel</Button>
                                        </Group>
                                    ) : (
                                        <Group grow>
                                            <Button type="button" onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                setIsEditing(true)
                                                }} 
                                                variant="light">Edit Profile</Button>
                                            {userRole === 'nurse' && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    color="red"
                                                    onClick={() => {
                                                        setUserId(null);
                                                        setPatientUsername('');
                                                        setPatientSearchResults([]);
                                                    }}
                                                >
                                                    Switch Patient
                                                </Button>
                                            )}
                                        </Group>
                                    )}
                                </div>
                            </Stack>
                        </form>
                    )}
                </Stack>
            </Paper>
        </Container>
    );
}