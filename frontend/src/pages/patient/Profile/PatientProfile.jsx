import { useEffect, useState } from 'react';
import axios from 'axios';
import Cookies from 'js-cookie';
import { 
    Stack, Title, Text, TextInput, Textarea, 
    Button, Select, Loader, Alert, Container, Paper 
} from '@mantine/core';

export default function PatientProfilePage() {
    // Data State
    const [patient, setPatient] = useState({
        date_of_birth: '',
        name: '',
        gender: '',
        address: '',
        phone_number: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        allergies: 'None',
        past_medical_history: '',
    });
    
    const [userId, setUserId] = useState(null);
    
    // UI State
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isCreateMode, setIsCreateMode] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        const fetchPatientData = async () => {
            try {
                const token = Cookies.get('accessToken');
                if (!token) {
                    setError("Session expired. Please log in again.");
                    setLoading(false);
                    return;
                }

                // 1. Identify the logged-in User
                const userRes = await axios.get(`${import.meta.env.VITE_API_URL}/me/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                const fetchedId = userRes.data.user_id;
                setUserId(fetchedId);

                // 2. Try to fetch the specific Patient Profile
                try {
                    const profileRes = await axios.get(`${import.meta.env.VITE_API_URL}/patients/${fetchedId}/`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    setPatient(profileRes.data);
                    setIsCreateMode(false);
                } catch (err) {
                    // If backend returns 404, the user exists but has no profile record yet
                    if (err.response && err.response.status === 404) {
                        setIsCreateMode(true);
                    } else {
                        throw err;
                    }
                }
            } catch (err) {
                console.error("Fetch Error:", err);
                setError(err.data  || "Failed to load profile data.");
            } finally {
                setLoading(false);
            }
        };

        fetchPatientData();
    }, []);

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
                // POST request to create. We include the user ID.
                await axios.post(`${import.meta.env.VITE_API_URL}/patients/`, 
                    { ...patient, user: userId }, 
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setIsCreateMode(false);
            } else {
                // PUT request to update
                await axios.put(`${import.meta.env.VITE_API_URL}/patients/${userId}/`, 
                    patient, 
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setIsEditing(false);
            }
            alert("Profile saved successfully!");
        } catch (err) {
            setError("Save failed: " + JSON.stringify(err.response?.data || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Container mt="xl" textalign="center"><Loader size="xl" /></Container>;

    return (
        <Container size="sm" py="xl">
            <Paper shadow="xs" p="xl" withBorder>
                <Stack spacing="md">
                    <Title order={1}>
                        {isCreateMode ? "Create Patient Profile" : "Your Medical Profile"}
                    </Title>

                    {error && <Alert color="red" title="Error">{error}</Alert>}

                    <form onSubmit={handleSubmit}>
                        <Stack spacing="sm">
                            <Text weight={700} size="lg" mt="md">Identification</Text>
                            {/* no changes, readonly field */}
                            <TextInput
                                label="Medical Record Number (MRN)"
                                name="medical_record_number"
                                value={patient.medical_record_number || 'Will be auto-generated upon submission -- refresh after saving to see it here'}
                                readOnly
                            />

                            <TextInput
                                label="Full Name"
                                name="full_name"
                                value={patient.patient_name || ''}
                                onChange={handleChange}
                                readOnly={!isCreateMode && !isEditing}
                            />

                            <Text weight={700} size="lg" mt="md">Demographics</Text>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <TextInput
                                    type="date"
                                    label="Date of Birth"
                                    name="date_of_birth"
                                    value={patient.date_of_birth || ''}
                                    onChange={handleChange}
                                    readOnly={!isCreateMode && !isEditing}
                                />
                                <Select
                                    label="Gender"
                                    placeholder="Select gender"
                                    data={[
                                        { value: 'male', label: 'Male' },
                                        { value: 'female', label: 'Female' },
                                        { value: 'other', label: 'Other' },
                                        { value: 'prefer_not_to_say', label: 'Prefer not to say' },
                                    ]}
                                    value={patient.gender}
                                    onChange={(val) => handleSelectChange('gender', val)}
                                    disabled={!isCreateMode && !isEditing}
                                />
                            </div>

                            <TextInput
                                label="Phone Number"
                                name="phone_number"
                                value={patient.phone_number}
                                onChange={handleChange}
                                readOnly={!isCreateMode && !isEditing}
                            />

                            <Textarea
                                label="Residential Address"
                                name="address"
                                value={patient.address}
                                onChange={handleChange}
                                readOnly={!isCreateMode && !isEditing}
                            />

                            <Text weight={700} size="lg" mt="md">Physical Attributes</Text>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <TextInput
                                    label="Weight (kg)"
                                    name="weight_kg"
                                    placeholder="e.g. 70.5"
                                    type="number"
                                    step="0.1"
                                    value={patient.weight_kg || ''}
                                    onChange={handleChange}
                                    readOnly={!isCreateMode && !isEditing}
                                />
                                <TextInput
                                    label="Height (cm)"
                                    name="height_cm"
                                    placeholder="e.g. 175"
                                    type="number"
                                    value={patient.height_cm || ''}
                                    onChange={handleChange}
                                    readOnly={!isCreateMode && !isEditing}
                                />
                            </div>

                            <Text weight={700} size="lg" mt="md">Medical History</Text>
                            <Textarea
                                label="Known Allergies"
                                name="allergies"
                                value={patient.allergies}
                                onChange={handleChange}
                                readOnly={!isCreateMode && !isEditing}
                            />

                            <Textarea
                                label="Past Medical History"
                                name="past_medical_history"
                                value={patient.past_medical_history}
                                onChange={handleChange}
                                readOnly={!isCreateMode && !isEditing}
                                placeholder="Describe chronic conditions or past illnesses"
                            />

                            <Text weight={700} size="lg" mt="md">Emergency Contact</Text>
                            <TextInput
                                label="Contact Name"
                                name="emergency_contact_name"
                                value={patient.emergency_contact_name}
                                onChange={handleChange}
                                readOnly={!isCreateMode && !isEditing}
                            />

                            <div style={{ marginTop: '20px' }}>
                                {isCreateMode ? (
                                    <Button type="submit" fullWidth color="blue">Create Profile</Button>
                                ) : isEditing ? (
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <Button type="submit" color="green" style={{ flex: 1 }}>Save Changes</Button>
                                        <Button variant="outline" color="gray" onClick={() => setIsEditing(false)}>Cancel</Button>
                                    </div>
                                ) : (
                                    <Button onClick={() => setIsEditing(true)} fullWidth variant="light">Edit Profile</Button>
                                )}
                            </div>
                        </Stack>
                    </form>
                </Stack>
            </Paper>
        </Container>
    );
}