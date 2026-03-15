import { useEffect, useState } from 'react';
import axios from 'axios';
import Cookies from 'js-cookie';
import {
    Stack, Title, Text, TextInput,
    Button, Loader, Container, Paper, Group,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconAlertCircle } from '@tabler/icons-react';

// Extended fields (department, specialty, etc.) don't exist in backend yet.
// TODO: migrate these to a dedicated DoctorProfile Model and API endpoint.

export default function DoctorProfile() {
    // --- core fields from /me/ ---
    const [profile, setProfile] = useState({
        user_id: null,
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        phone_number: '',
        department: '',
        specialty: '',
        subspecialty: '',
        license_number: '',
        clinic_location: '',
        employee_id: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
    });

    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading]     = useState(true);

    // Editable snapshots (restored on Cancel)
    const [draft, setDraft]         = useState({});

    useEffect(() => {
        const fetchMe = async () => {
            try {
                const token = Cookies.get('accessToken');
                const res = await axios.get(`${import.meta.env.VITE_API_URL}/me/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setProfile(res.data);
            } catch (err) {
                notifications.show({
                    title: 'Error Loading Profile',
                    message: err?.response?.data?.detail ||
                             err?.response?.data?.error ||
                             err?.message || 'Failed to load profile. Please refresh.',
                    color: 'red',
                    icon: <IconAlertCircle size={16} />,
                });
            } finally {
                setLoading(false);
            }
        };
        fetchMe();
    }, []);

    const startEditing = () => {
        setDraft({ ...profile });
        setIsEditing(true);
    };

    const cancelEditing = () => {
        setProfile({ ...draft });
        setIsEditing(false);
    };

    const handleProfileChange = (e) => {
        const { name, value } = e.target;
        setProfile((prev) => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            const token = Cookies.get('accessToken');
            const res = await axios.patch(
                `${import.meta.env.VITE_API_URL}/me/`,
                { first_name: profile.first_name, last_name: profile.last_name, email: profile.email },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setProfile(res.data);
            setIsEditing(false);
        } catch (err) {
            notifications.show({
                title: 'Error Saving Profile',
                message: err?.response?.data?.detail ||
                         err?.response?.data?.error ||
                         err?.message || 'Failed to save profile. Please try again.',
                color: 'red',
                icon: <IconAlertCircle size={16} />,
            });
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Container mt="xl" style={{ textAlign: 'center' }}><Loader size="xl" /></Container>;

    const ro = !isEditing; // shorthand: readOnly when not editing

    return (
        <Container size="sm" py="xl">
            <Paper shadow="xs" p="xl" withBorder>
                <Stack gap="md">
                    <Title order={1}>Doctor Profile</Title>

                    {/* ── Identity ── */}
                    <Text fw={700} size="lg" mt="md">Identity</Text>

                    <TextInput
                        label="Username"
                        value={profile.username}
                        readOnly
                        variant="filled"
                        description="Username cannot be changed."
                    />

                    <Group grow>
                        <TextInput
                            label="First Name"
                            name="first_name"
                            value={profile.first_name}
                            onChange={handleProfileChange}
                            readOnly={ro}
                        />
                        <TextInput
                            label="Last Name"
                            name="last_name"
                            value={profile.last_name}
                            onChange={handleProfileChange}
                            readOnly={ro}
                        />
                    </Group>

                    <TextInput
                        label="Work Email"
                        name="email"
                        type="email"
                        value={profile.email}
                        onChange={handleProfileChange}
                        readOnly={ro}
                    />

                    <TextInput
                        label="Phone / Pager"
                        name="phone_number"
                        value={profile.phone_number}
                        onChange={handleProfileChange}
                        readOnly={ro}
                        placeholder="e.g. +1 416-555-0200"
                    />

                    <Group grow>
                        <TextInput
                            label="Employee ID"
                            name="employee_id"
                            value={profile.employee_id}
                            onChange={handleProfileChange}
                            readOnly={ro}
                            placeholder="e.g. EMP-00456"
                        />
                        <TextInput
                            label="License Number"
                            name="license_number"
                            value={profile.license_number}
                            onChange={handleProfileChange}
                            readOnly={ro}
                            placeholder="e.g. CPSO-123456"
                        />
                    </Group>

                    {/* ── Clinical Information ── */}
                    <Text fw={700} size="lg" mt="md">Clinical Information</Text>

                    <Group grow>
                        <TextInput
                            label="Department"
                            name="department"
                            value={profile.department}
                            onChange={handleProfileChange}
                            readOnly={ro}
                            placeholder="e.g. Internal Medicine"
                        />
                        <TextInput
                            label="Specialty"
                            name="specialty"
                            value={profile.specialty}
                            onChange={handleProfileChange}
                            readOnly={ro}
                            placeholder="e.g. Cardiology"
                        />
                    </Group>

                    <TextInput
                        label="Subspecialty"
                        name="subspecialty"
                        value={profile.subspecialty}
                        onChange={handleProfileChange}
                        readOnly={ro}
                        placeholder="e.g. Interventional Cardiology"
                    />

                    <TextInput
                        label="Clinic / Office Location"
                        name="clinic_location"
                        value={profile.clinic_location}
                        onChange={handleProfileChange}
                        readOnly={ro}
                        placeholder="e.g. Room 204, Wing B"
                    />

                    {/* ── Emergency Contact ── */}
                    <Text fw={700} size="lg" mt="md">Emergency Contact</Text>

                    <Group grow>
                        <TextInput
                            label="Contact Name"
                            name="emergency_contact_name"
                            value={profile.emergency_contact_name}
                            onChange={handleProfileChange}
                            readOnly={ro}
                        />
                        <TextInput
                            label="Contact Phone"
                            name="emergency_contact_phone"
                            value={profile.emergency_contact_phone}
                            onChange={handleProfileChange}
                            readOnly={ro}
                        />
                    </Group>

                    {/* ── Action Buttons ── */}
                    <div style={{ marginTop: '20px' }}>
                        {isEditing ? (
                            <Group grow>
                                <Button color="green" onClick={handleSave}>Save Changes</Button>
                                <Button variant="outline" color="gray" onClick={cancelEditing}>Cancel</Button>
                            </Group>
                        ) : (
                            <Button variant="light" onClick={startEditing}>Edit Profile</Button>
                        )}
                    </div>
                </Stack>
            </Paper>
        </Container>
    );
}
