// import React, { useState, useEffect } from 'react';
// import Cookies from 'js-cookie';
// import axios from 'axios';

// const PatientProfile = () => {
//     const [patient, setPatient] = useState(null);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [profileCreated, setProfileCreated] = useState(false);
//     const [id, setId] = useState(0); // Placeholder for patient ID, replace with actual logic to get patient ID

//     useEffect(() => {
//         const fetchPatientProfile = async () => {
//             try {
//                 const token = Cookies.get('accessToken'); // Get token from cookie

//                 const userResponse = await axios.get(`${import.meta.env.VITE_API_URL}/me/`, {
//                     headers: { Authorization: `Bearer ${token}` }
//                 });
//                 const userData = userResponse.data;
//                 const fetchedId = userData.user_id; // Assuming the /me/ endpoint returns the user's ID
//                 setId(fetchedId); 

//                 try {
//                     const response = await axios.get(`/api/patients/${fetchedId}`, {  
//                         headers: { Authorization: `Bearer ${token}` }
//                     });

//                     setPatient(response.data);
//                     setProfileCreated(true);
//                     setError(null);
//                 } catch (profileErr) {
//                     if (profileErr.response && profileErr.response.status === 404) {
//                         setProfileCreated(false);
//                         setPatient({});
//                         setError('Patient profile not found. Please create your profile.');
//                     } else {
//                         setError('An error occurred while fetching the patient profile.');
//                     }
//                 }
                
//             } catch (err) {
//                 setError(err.message || 'Failed to load patient profile');
//                 setPatient(null);
//             } finally {
//                 setLoading(false);
//             }
//         };

//         fetchPatientProfile();
//     }, []);

//     if (loading) return <div>Loading...</div>;
//     if (error) return <div>Error: {error}</div>;

//     return (
//         <div className="patient-profile">
//             <h1>Patient Profile</h1>
//             {patient && (
//                 <div className="profile-content">
//                     <div className="profile-section">
//                         <h2>{patient.firstName} {patient.lastName}</h2>
//                         <p><strong>Email:</strong> {patient.email}</p>
//                         <p><strong>Phone:</strong> {patient.phone}</p>
//                         <p><strong>Date of Birth:</strong> {patient.dateOfBirth}</p>
//                         <p><strong>Gender:</strong> {patient.gender}</p>
//                     </div>
//                     <div className="profile-section">
//                         <h3>Medical Information</h3>
//                         <p><strong>Blood Type:</strong> {patient.bloodType}</p>
//                         <p><strong>Allergies:</strong> {patient.allergies || 'None'}</p>
//                         <p><strong>Medical History:</strong> {patient.medicalHistory || 'None'}</p>
//                     </div>
//                     <div className="profile-section">
//                         <h3>Contact Information</h3>
//                         <p><strong>Address:</strong> {patient.address}</p>
//                         <p><strong>Emergency Contact:</strong> {patient.emergencyContact}</p>
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// export default PatientProfile;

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
        medical_record_number: '',
        date_of_birth: '',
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
                
                const fetchedId = userRes.data.id;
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
                setError(err.response?.data?.detail || "Failed to load profile data.");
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

    if (loading) return <Container mt="xl" textAlign="center"><Loader size="xl" /></Container>;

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
                            <TextInput
                                label="Medical Record Number (MRN)"
                                name="medical_record_number"
                                placeholder="e.g. PAT-12345"
                                value={patient.medical_record_number}
                                onChange={handleChange}
                                readOnly={!isCreateMode && !isEditing}
                                required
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