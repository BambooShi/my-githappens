import React, { useState } from 'react';
import {
  Paper,
  Title,
  Text,
  Group,
  Stack,
  Box,
  TextInput,
  Select,
  Badge,
  Avatar,
  Divider,
  SegmentedControl,
  Grid,
  ActionIcon,
} from '@mantine/core';
import {
  IconSearch,
  IconUser,
  IconStethoscope,
  IconEdit,
  IconCircleDot,
} from '@tabler/icons-react';
import StatusPill from '../../../components/nurse/StatusPill.jsx';
import styles from './DailyQueue.module.css';

export default function DailyQueue() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all');

  // TODO: Mock data - replace with API calls
  const [patients, setPatients] = useState([
    {
      id: '8832-K',
      name: 'Elena Rodriguez',
      age: 28,
      gender: 'Female',
      reason: 'Acute chest pain and shortness of breath starting 2 hours ago.',
      status: 'unassigned',
      priority: 'high',
      assignedDoctor: null,
    },
    {
      id: '1029-X',
      name: 'Marcus Thorne',
      age: 64,
      gender: 'Male',
      reason: 'Annual wellness check and prescription refill for metformin.',
      status: 'unassigned',
      priority: 'low',
      assignedDoctor: null,
    },
    {
      id: '4421-P',
      name: 'James Wilson',
      age: 52,
      gender: 'Male',
      reason: 'Post-op follow up for knee replacement',
      status: 'inService',
      priority: 'medium',
      assignedDoctor: 'dr-adebayo',
    },
  ]);

  const doctors = [
    { value: 'dr-adebayo', label: 'Dr. Sarah Adebayo (Cardiology)', status: 'available' },
    { value: 'dr-smith', label: 'Dr. John Smith (General)', status: 'busy' },
    { value: 'dr-jenkins', label: 'Dr. Lisa Jenkins (ER)', status: 'offline' },
    { value: 'dr-lee', label: 'Dr. Michael Lee (Internal)', status: 'available' },
  ];

  const priorityOptions = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
  ];

  const handleAssignDoctor = (patientId, doctorId) => {
    setPatients((prev) =>
      prev.map((patient) =>
        patient.id === patientId
          ? { 
              ...patient, 
              assignedDoctor: doctorId,
              status: doctorId ? 'assigned' : 'unassigned'
            }
          : patient
      )
    );
  };

  const handlePriorityChange = (patientId, priority) => {
    setPatients((prev) =>
      prev.map((patient) =>
        patient.id === patientId ? { ...patient, priority } : patient
      )
    );
  };

  const unassignedPatients = patients.filter((p) => p.status === 'unassigned');
  const assignedPatients = patients.filter((p) => p.status !== 'unassigned');

  const filteredUnassigned = unassignedPatients.filter(
    (p) =>
      filterTab === 'all' ||
      (filterTab === 'unassigned' && p.status === 'unassigned') ||
      (filterTab === 'assigned' && p.status !== 'unassigned')
  );

  const filteredAssigned = assignedPatients.filter(
    (p) =>
      filterTab === 'all' ||
      (filterTab === 'unassigned' && p.status === 'unassigned') ||
      (filterTab === 'assigned' && p.status !== 'unassigned')
  );

  function PatientCard({ patient, isUnassigned }) {
    return (
      <Paper
        p="lg"
        withBorder
        radius="lg"
        className={`${styles.patientCard} ${isUnassigned ? styles.unassignedCard : ''}`}
      >
        <Grid gutter="md" align="center">
          {/* Patient Info Section */}
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Group gap="md" wrap="nowrap">
              <Avatar size="lg" radius="xl" color="blue">
                <IconUser size={24} />
              </Avatar>
              <Box>
                <Text fw={700} size="md">
                  {patient.name}
                </Text>
                <Text size="xs" c="dimmed">
                  {patient.age} years • {patient.gender} • ID: {patient.id}
                </Text>
              </Box>
            </Group>
          </Grid.Col>

          {/* Reason Section */}
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Box>
              <Text size="xs" tt="uppercase" fw={800} mb={4}>
                Reason for Visit
              </Text>
              <Text size="sm" fs="italic" c="dimmed">
                "{patient.reason}"
              </Text>
            </Box>
          </Grid.Col>

          {/* Status & Actions Section */}
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Stack gap="md">
              <Group gap="md" wrap="wrap">
                {/* Status Badge */}
                <Box>
                  <Text size="xs" tt="uppercase" fw={800} mb={4}>
                    Status
                  </Text>
                  <StatusPill
                    status={patient.status}
                    type="assignment"
                    withDot
                  />
                </Box>

                {/* Priority Selector */}
                <Box style={{ minWidth: 120 }}>
                  <Text size="xs" tt="uppercase" fw={800} mb={4}>
                    Priority
                  </Text>
                  <Select
                    data={priorityOptions}
                    value={patient.priority}
                    onChange={(value) => handlePriorityChange(patient.id, value)}
                    size="xs"
                    radius="md"
                    styles={{
                      input: {
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        fontSize: 11,
                      },
                    }}
                  />
                </Box>
              </Group>

              {/* Doctor Assignment */}
              <Box>
                <Text size="xs" tt="uppercase" fw={800} mb={4}>
                  {patient.assignedDoctor ? 'Assigned To' : 'Assign To'}
                </Text>
                {patient.assignedDoctor ? (
                  <Group
                    gap="sm"
                    p="xs"
                    className={styles.assignedDoctorBox}
                  >
                    <IconStethoscope size={16} />
                    <Text size="xs" fw={700} style={{ flex: 1 }}>
                      {doctors.find((d) => d.value === patient.assignedDoctor)?.label}
                    </Text>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="gray"
                      onClick={() => handleAssignDoctor(patient.id, null)}
                    >
                      <IconEdit size={14} />
                    </ActionIcon>
                  </Group>
                ) : (
                  <Select
                    placeholder="Search & Select Doctor..."
                    data={doctors}
                    value={patient.assignedDoctor}
                    onChange={(value) => handleAssignDoctor(patient.id, value)}
                    searchable
                    size="xs"
                    radius="md"
                    styles={{
                      input: {
                        fontWeight: 700,
                        fontSize: 11,
                      },
                    }}
                  />
                )}
              </Box>
            </Stack>
          </Grid.Col>
        </Grid>
      </Paper>
    );
  }

  return (
    <Stack gap="xl">
      {/* Header Section */}
      <Box>
        <Group gap="lg">
        {/* TODO: change this date to dynamic date */}
          <Text size="sm" c="dimmed">
            Monday, Oct 24 • Global Intake
          </Text>
          <Badge
            variant="light"
            color="yellow"
            size="lg"
            radius="md"
            fw={900}
            leftSection={<IconCircleDot size={12} />}
          >
            {unassignedPatients.length} Unassigned
          </Badge>
        </Group>
      </Box>

      {/* Filter Tabs and Search */}
      <Group gap="md" wrap="wrap">
        <SegmentedControl
          value={filterTab}
          onChange={setFilterTab}
          data={[
            { label: 'All Patients', value: 'all' },
            { label: 'Unassigned', value: 'unassigned' },
            { label: 'In Service', value: 'assigned' },
          ]}
          radius="md"
          size="xs"
          styles={{
            label: {
              fontWeight: 700,
            },
          }}
        />
        <TextInput
          placeholder="Search patients or doctors..."
          leftSection={<IconSearch size={16} />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          radius="md"
          size="sm"
          style={{ flex: 1, maxWidth: 400 }}
        />
      </Group>

      {/* Pending Assignment Section */}
      {(filterTab === 'all' || filterTab === 'unassigned') && filteredUnassigned.length > 0 && (
        <Box>
          <Group gap="xs" mb="md">
            <Box className={styles.sectionDot} style={{ backgroundColor: 'var(--mantine-color-yellow-6)' }} />
            <Text size="md" tt="uppercase" fw={900}>
              Pending Assignment
            </Text>
          </Group>
          <Stack gap="sm">
            {filteredUnassigned.map((patient) => (
              <PatientCard key={patient.id} patient={patient} isUnassigned />
            ))}
          </Stack>
        </Box>
      )}

      {/* Assigned & In Progress Section */}
      {(filterTab === 'all' || filterTab === 'assigned') && filteredAssigned.length > 0 && (
        <Box>
          <Group gap="xs" mb="md">
            <Box className={styles.sectionDot} style={{ backgroundColor: 'var(--mantine-color-green-6)' }} />
            <Text size="md" tt="uppercase" fw={900}>
              Assigned & In Progress
            </Text>
          </Group>
          <Stack gap="sm">
            {filteredAssigned.map((patient) => (
              <PatientCard key={patient.id} patient={patient} isUnassigned={false} />
            ))}
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
