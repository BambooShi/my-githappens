import React, { useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import axios from 'axios';

const PatientProfile = () => {
    const [patient, setPatient] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [id, setId] = useState(0); // Placeholder for patient ID, replace with actual logic to get patient ID

    useEffect(() => {
        const fetchPatientProfile = async () => {
            try {
                const token = Cookies.get('accessToken'); // Get token from cookie

                const userResponse = await axios.get(`${import.meta.env.VITE_API_URL}/me/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const userData = userResponse.data;
                const fetchedId = userData.user_id; // Assuming the /me/ endpoint returns the user's ID
                setId(fetchedId); 

                const response = await axios.get(`/api/patients/${fetchedId}`, {  
                        headers: { Authorization: `Bearer ${token}` }
                });

                setPatient(response.data);
                setError(null);
            } catch (err) {
                setError(err.message || 'Failed to load patient profile');
                setPatient(null);
            } finally {
                setLoading(false);
            }
        };

        fetchPatientProfile();
    }, []);

    if (loading) return <div>Loading...</div>;
    if (error) return <div>Error: {error}</div>;

    return (
        <div className="patient-profile">
            <h1>Patient Profile</h1>
            {patient && (
                <div className="profile-content">
                    <div className="profile-section">
                        <h2>{patient.firstName} {patient.lastName}</h2>
                        <p><strong>Email:</strong> {patient.email}</p>
                        <p><strong>Phone:</strong> {patient.phone}</p>
                        <p><strong>Date of Birth:</strong> {patient.dateOfBirth}</p>
                        <p><strong>Gender:</strong> {patient.gender}</p>
                    </div>
                    <div className="profile-section">
                        <h3>Medical Information</h3>
                        <p><strong>Blood Type:</strong> {patient.bloodType}</p>
                        <p><strong>Allergies:</strong> {patient.allergies || 'None'}</p>
                        <p><strong>Medical History:</strong> {patient.medicalHistory || 'None'}</p>
                    </div>
                    <div className="profile-section">
                        <h3>Contact Information</h3>
                        <p><strong>Address:</strong> {patient.address}</p>
                        <p><strong>Emergency Contact:</strong> {patient.emergencyContact}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientProfile;