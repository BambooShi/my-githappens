import { useEffect, useState } from 'react';
import axios from 'axios';
import Cookies from 'js-cookie';
import {
    Stack, Title, Text, TextInput,
    Button, Loader, Container, Paper, Group,
} from '@mantine/core';
import {notifications} from '@mantine/notifications';
import { IconAlertCircle } from '@tabler/icons-react';

// Extended fields (department, station, etc.) don't exist in backend yet.
// TODO: migrate these to a dedicated NurseProfile Model and API endpoint.

export default function NurseProfile() {
    const [profile, setProfile] = useState({
        user_id: null,
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        phone_number: '',
        department: '',
        station: '',
        role_title: '',
        employee_id: '',
        license_number: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
    });

    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading]     = useState(true);

    // Snapshot for cancel support
    const [draft, setDraft] = useState({});

    useEffect(() => {
        const fetchMe = async () => {
            try {
                const token = Cookies.get('accessToken');
                const res = await axios.get(`${import.meta.env.VITE_API_URL}/me/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setProfile((prev) => ({ ...prev, ...res.data }));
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
            setProfile((prev) => ({ ...prev, ...res.data }));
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

    const ro = !isEditing;

    return (
        <Container size="sm" py="xl">
            <Paper shadow="xs" p="xl" withBorder>
                <Stack gap="md">
                    <Title order={1}>Nurse Profile</Title>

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
                        label="Phone Number"
                        name="phone_number"
                        value={profile.phone_number}
                        onChange={handleProfileChange}
                        readOnly={ro}
                        placeholder="e.g. +1 416-555-0100"
                    />

                    {/* ── Work Details ── */}
                    <Text fw={700} size="lg" mt="md">Work Details</Text>

                    <Group grow>
                        <TextInput
                            label="Department / Unit"
                            name="department"
                            value={profile.department}
                            onChange={handleProfileChange}
                            readOnly={ro}
                            placeholder="e.g. Emergency"
                        />
                        <TextInput
                            label="Station / Ward"
                            name="station"
                            value={profile.station}
                            onChange={handleProfileChange}
                            readOnly={ro}
                            placeholder="e.g. Station 4 – ER"
                        />
                    </Group>

                    <Group grow>
                        <TextInput
                            label="Role Title"
                            name="role_title"
                            value={profile.role_title}
                            onChange={handleProfileChange}
                            readOnly={ro}
                            placeholder="e.g. Registered Nurse"
                        />
                        <TextInput
                            label="Employee ID"
                            name="employee_id"
                            value={profile.employee_id}
                            onChange={handleProfileChange}
                            readOnly={ro}
                            placeholder="e.g. EMP-00123"
                        />
                    </Group>

                    <TextInput
                        label="License / Registration Number"
                        name="license_number"
                        value={profile.license_number}
                        onChange={handleProfileChange}
                        readOnly={ro}
                        placeholder="e.g. CNO-123456"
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
