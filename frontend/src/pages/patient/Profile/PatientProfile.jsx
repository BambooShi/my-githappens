import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Cookies from 'js-cookie';
import { 
    Stack, Title, Text, TextInput, Textarea, 
    Button, Select, Loader, Alert, Container, Paper, Group
} from '@mantine/core';
import { notifications } from '@mantine/notifications';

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
import {getUserLoginStatus} from '../../../services/api';
import { getPatientProfile, createPatient, updatePatient, getPatientIdByUsername } from '../../../services/patientService';

export default function PatientProfilePage() {
    // Data State
    const [patient, setPatient] = useState(INITIALPATIENT);

    const { doc_patient_id } = useParams();

    const [patient_username, setPatientUsername] = useState(''); // for nurse to input which patient's profile to view/edit
    
    const [userId, setUserId] = useState(null);
    const userRole = Cookies.get('userRole'); // Get user role from cookies
    
    // UI State
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isCreateMode, setIsCreateMode] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    const fetchInitialData = async () => {
            try {
                // If user is a patient, load their own profile automatically
                if (userRole === 'patient') {
                    const userRes = await getUserLoginStatus();
                    const myId = userRes.data.user_id;
                    setUserId(myId);
                    await fetchProfile(myId);
                } else if (userRole === 'nurse') {
                    // If nurse, we wait for them to input a username
                    setLoading(false);
                } else {
                    // if doctor, they should only access specific patient profile
                    setUserId(doc_patient_id);
                    await fetchProfile(doc_patient_id);
                }
            } catch (err) {
                setError("Failed to initialize: " + err.message);
                setLoading(false);
            }
        };

    useEffect(() => {
        fetchInitialData();
    }, [doc_patient_id]);

    const fetchProfile = async (id, shouldResetEditMode = true) => {
        try {
            const profileRes = await getPatientProfile(id);
            setPatient(profileRes.data);
            setIsCreateMode(false);

            // only reset editing if requested
            if (shouldResetEditMode) setIsEditing(false);
        } catch (err) {
            if (!patient.medical_record_number) { // a cheeky way to check if patient data is empty, since 404 could mean either user doesn't exist or patient profile doesn't exist
                setIsCreateMode(true);
            }
            if (err.response && err.response.status === 404 && userRole === 'patient') {
                // new patient profile -- read from user object
                const userRes = await getUserLoginStatus();

                // Reset form for creation but keep names if available
                setPatient({ ...INITIALPATIENT, first_name: userRes.data.first_name, last_name: userRes.data.last_name, medical_record_number: '' });
            } else if (err.response && err.response.status === 404 && (userRole === 'nurse' || userRole === 'doctor')) {
                // read the patient first name and last name from the user object
                const patientRes = await axios.get(`${import.meta.env.VITE_API_URL}/users/${id}/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setPatient({ ...INITIALPATIENT, first_name: patientRes.data.first_name, last_name: patientRes.data.last_name });
                console.log("Patient profile not found, but user exists. Switching to create mode with pre-filled name.");
            } else {
                throw err;
            }
        } finally {
            setLoading(false);
        }
    };

    // Nurse helper to find patient ID by username
    const handleSearchPatient = async () => {
        if (!patient_username) return;
        setLoading(true);
        setError(null);
        try {
            // Updated to correct query param syntax: ?username=...
            const res = await getPatientIdByUsername(patient_username);

            console.log("Lookup response:", res); // Debugging
            const foundId = res.data.patient_id;
            setPatient({ ...INITIALPATIENT, first_name: res.data.first_name, last_name: res.data.last_name });
            setUserId(foundId);
            console.log("Found patient ID:", foundId); // Debugging
            await fetchProfile(foundId);
        } catch (err) {
            if (!patient.medical_record_number) { // if no patient data, it means search failed / patient profile doesn't exist
                setError("Patient profile does not yet exist. You can create a new profile for this user.");
                setIsCreateMode(true);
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        const token = Cookies.get('accessToken');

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
            await fetchProfile(userId, token);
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
                    <Title order={1}>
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
                        <Paper withBorder p="md" mb="md" className={styles.patientProfile}>
                            <Text weight={500} mb="xs">Step 1: Locate Patient Account</Text>
                            <Group align="flex-end">
                                <TextInput 
                                    label="Enter Patient Username" 
                                    placeholder="e.g. jdoe123" 
                                    value={patient_username}
                                    onChange={(e) => setPatientUsername(e.target.value)}
                                    style={{ flex: 1 }}
                                />
                                <Button onClick={handleSearchPatient}>Find Patient</Button>
                            </Group>
                        </Paper>
                    )}

                    {(userId) && (
                        <form onSubmit={handleSubmit}>
                            <Stack spacing="sm">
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
                                                <Button type="button" variant="outline" color="red" onClick={() => {setUserId(null); setPatientUsername('');}}>Switch Patient</Button>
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