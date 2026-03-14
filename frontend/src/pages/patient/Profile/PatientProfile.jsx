import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import Cookies from 'js-cookie';
import { searchPatients } from '../../../services/patientService.js';
import { 
    Stack, Title, Text, TextInput, Textarea, 
    Button, Select, Loader, Alert, Container, Paper, Group
} from '@mantine/core';


export default function PatientProfilePage() {
    // Data State
    const [patient, setPatient] = useState({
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
        allergies: 'None',
        past_medical_history: '',
    });

    const { doc_patient_id } = useParams();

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
    });

    const fetchInitialData = async () => {
            try {
                const token = Cookies.get('accessToken');
                if (!token) {
                    setError("Session expired. Please log in again.");
                    setLoading(false);
                    return;
                }

                // If user is a patient, load their own profile automatically
                if (userRole === 'patient') {
                    const userRes = await axios.get(`${import.meta.env.VITE_API_URL}/me/`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    const myId = userRes.data.user_id;
                    setUserId(myId);
                    await fetchProfile(myId, token);
                } else if (userRole === 'nurse') {
                    // If nurse, we wait for them to input a username
                    setLoading(false);
                } else {
                    // if doctor, they should only access specific patient profile
                    setUserId(doc_patient_id);
                    await fetchProfile(doc_patient_id, token);
                }
            } catch (err) {
                setError("Failed to initialize: " + err.message);
                setLoading(false);
            }
        };

    useEffect(() => {
        fetchInitialData();
    }, [doc_patient_id]);

    const fetchProfile = async (id, token, shouldResetEditMode = true) => {
        try {
            const profileRes = await axios.get(`${import.meta.env.VITE_API_URL}/patients/${id}/`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setPatient(profileRes.data);
            setIsCreateMode(false);

            // only reset editing if requested
            if (shouldResetEditMode) setIsEditing(false);
        } catch (err) {
            if (err.response && err.response.status === 404) {
                // new patient profile -- read from user object
                const userRes = await axios.get(`${import.meta.env.VITE_API_URL}/me/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                setIsCreateMode(true);
                // Reset form for creation but keep names if available
                setPatient(prev => ({ ...prev, first_name: userRes.data.first_name, last_name: userRes.data.last_name, medical_record_number: '' }));
            } else {
                throw err;
            }
        } finally {
            setLoading(false);
        }
    };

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
        const token = Cookies.get('accessToken');

        try {
            const selectedUserId = selectedPatient.user || selectedPatient.id;
            setUserId(selectedUserId);
            await fetchProfile(selectedUserId, token);
        } catch (err) {
            setError('Failed to load selected patient profile.');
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
                await axios.post(`${import.meta.env.VITE_API_URL}/patients/`, 
                    { ...patient, user: userId }, 
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setIsCreateMode(false);
            } else {
                await axios.put(`${import.meta.env.VITE_API_URL}/patients/${userId}/`, 
                    patient, 
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setIsEditing(false);
            }
            alert("Profile saved successfully!");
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

                    {error && <Alert color="red" title="Error" withCloseButton onClose={() => setError(null)}>{error}</Alert>}

                    {/* Nurse Search Bar */}
                    {userRole === 'nurse' && !userId && (
                        <Paper withBorder p="md" mb="md" bg="gray.0">
                            <Text weight={500} mb="xs">Step 1: Locate Patient Account</Text>
                            <Stack gap="xs">
                                <TextInput 
                                    label="Enter Patient Username or MRN" 
                                    placeholder="e.g. JohnDoe or MRN12345" 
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
                                <Text weight={700} size="lg" mt="md">Identification</Text>
                                <TextInput
                                    label="Medical Record Number (MRN)"
                                    value={patient.medical_record_number || 'Auto-generated on save'}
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
                                        required
                                    />
                                    <Select
                                        label="Gender"
                                        placeholder="Select gender"
                                        data={['male', 'female', 'other', 'prefer not to say']}
                                        value={patient.gender}
                                        onChange={(val) => handleSelectChange('gender', val)}
                                        disabled={!isCreateMode && !isEditing}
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