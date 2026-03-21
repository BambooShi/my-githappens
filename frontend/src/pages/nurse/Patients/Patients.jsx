import React, { useEffect, useMemo } from 'react';
import {
  Table,
  Group,
  Text,
  Box,
  Title,
  Button,
  TextInput,
  Paper,
  Divider,
} from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { getPatientProfiles } from '../../../services/api.js';
import styles from './Patients.module.css';

const COLORS = ['blue', 'violet', 'red'];

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(dob) {
  if (!dob) return '—';
  const date = new Date(dob);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
}

function mapEntryToRow(entry) {
  const color = COLORS[entry.id % COLORS.length];
  const name = entry.patient_name || 'Unknown Patient';
  return {
    id: entry.id,
    username: entry.patient_username || '',
    name,
    initials: getInitials(name),
    color,
    dateOfBirth: entry.date_of_birth || null,
    gender: entry.gender || '',
    heightCm: entry.height_cm ?? null,
    weightKg: entry.weight_kg ?? null,
  };
}

export default function NursePatients() {
  const [rowsData, setRowsData] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const pageSize = 7;

  async function loadDirectoryEntries() {
    try {
      setLoading(true);
      const response = await getPatientProfiles();
      setRowsData(response.data.map(mapEntryToRow));
    } catch (error) {
      console.error('Failed to load patient profiles:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDirectoryEntries();
  }, []);

  // filter by search
  const sorted = useMemo(() => {
    return rowsData.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  }, [rowsData, search]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pagedRows = sorted.slice((page - 1) * pageSize, page * pageSize);

  function PatientDirectoryRow({ patient }) {
    return (
      <Table.Tr className={styles.tableBodyRow}>
        <Table.Td>
          <Group gap="sm" wrap="nowrap">
            <Box
              w={32}
              h={32}
              className={`${styles.recentInitials} ${styles[
                `recentInitials${patient.color.charAt(0).toUpperCase()}${patient.color.slice(1)}`
              ] || ''}`}
            >
              {patient.initials}
            </Box>
            <Text fw={600} size="sm" truncate>
              {patient.name}
            </Text>
          </Group>
        </Table.Td>

        <Table.Td>
          <Text size="sm">{patient.username}</Text>
        </Table.Td>

        <Table.Td>
          <Text size="sm">{formatDate(patient.dateOfBirth)}</Text>
        </Table.Td>

        <Table.Td>
          <Text size="sm" tt="capitalize">{patient.gender || '—'}</Text>
        </Table.Td>

        <Table.Td>
          <Text size="sm">{patient.heightCm != null ? `${patient.heightCm} cm` : '—'}</Text>
        </Table.Td>

        <Table.Td>
          <Text size="sm">{patient.weightKg != null ? `${patient.weightKg} kg` : '—'}</Text>
        </Table.Td>
      </Table.Tr>
    );
  }

  const rows = pagedRows.map((p, idx) => (
    <PatientDirectoryRow key={p.id ?? (page-1)*pageSize + idx} patient={p} />
  ));

  return (
    <Box>
<<<<<<< HEAD
      <Button mb="sm" color="blue" leftSection={<IconPlus size={16} />}>
        Register New Patient
=======
      <Modal
        opened={addModalOpen}
        onClose={handleCloseAddModal}
        title="Patient Intake Form"
        className={styles.patientForm}
        centered
      >
        <form onSubmit={handleSubmitAddPatient}>
          <Stack gap="sm">
            <TextInput
              label="Username"
              placeholder="Enter existing patient username"
              required
              value={formValues.username}
              onChange={(e) => {
                const username = e.currentTarget.value;
                setFormValues((prev) => ({
                  ...prev,
                  username,
                  firstName: '',
                  lastName: '',
                }));
              }}
              onBlur={handleUsernameBlur}
              rightSection={lookupLoading ? <Text size="xs">...</Text> : null}
            />

            <Box>
              <Text size="sm" fw={500} mb={4}>
                Patient Name
              </Text>
              <Text size="sm" c={autofilledPatientName ? undefined : 'dimmed'}>
                {lookupLoading
                  ? 'Looking up patient...'
                  : autofilledPatientName || (formValues.username.trim() ? 'Unknown Patient' : 'Enter Username')}
              </Text>
            </Box>

            <TextInput
              label="Complaint"
              placeholder="Enter complaint"
              required
              value={formValues.complaint}
              onChange={(e) => {
                const complaint = e.currentTarget.value;
                setFormValues((prev) => ({ ...prev, complaint }));
              }}
            />

            <TextInput
              label="Admittance Time"
              type="datetime-local"
              required
              value={formValues.admittedAt}
              onChange={(e) => {
                const admittedAt = e.currentTarget.value;
                setFormValues((prev) => ({ ...prev, admittedAt }));
              }}
            />

            <Select
              label="Status"
              value={formValues.status}
              onChange={(value) => setFormValues((prev) => ({ ...prev, status: value || 'pending' }))}
              data={[
                { value: 'pending', label: 'Pending' },
                { value: 'transcribing', label: 'Transcribing' },
                { value: 'review', label: 'Review' },
                { value: 'success', label: 'Success' },
              ]}
            />

            <Switch
              label="Mark as urgent"
              checked={formValues.urgent}
              onChange={(e) => {
                const urgent = e.currentTarget.checked;
                setFormValues((prev) => ({ ...prev, urgent }));
              }}
            />

            {formError && (
              <Text size="sm" c="red">
                {formError}
              </Text>
            )}

            <Group justify="flex-end" mt="xs">
              <Button variant="default" onClick={handleCloseAddModal} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Add Patient
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Button mb="sm" color="blue" leftSection={<IconPlus size={16} />} onClick={handleOpenAddModal}>
        Add Patient
>>>>>>> 7a06cec533d15f29fb09e274955526c656ef5029
      </Button>

      <Paper withBorder radius="md">
        <Group justify="space-between" px="md" py="sm" sx={{ alignItems: 'center' }}>
          <Title order={3} style={{ flex: '0 0 auto' }}>Patient Directory</Title>
          <TextInput
            placeholder="Search by name..."
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            size="xs"
            sx={{ flex: '1 1 auto' }}
            ml="md"
          />
        </Group>
        <Divider />
        <Table.ScrollContainer minWidth={500}>
          <Table verticalSpacing="sm" striped>
            <Table.Thead>
              <Table.Tr className={styles.tableHeaderRow}>
                <Table.Th>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Patient Name
                  </Text>
                </Table.Th>
                <Table.Th>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Username
                  </Text>
                </Table.Th>
                <Table.Th>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Date of Birth
                  </Text>
                </Table.Th>
                <Table.Th>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Gender
                  </Text>
                </Table.Th>
                <Table.Th>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Height
                  </Text>
                </Table.Th>
                <Table.Th>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                    Weight
                  </Text>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>{rows}</Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group py="md" px="md" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <Text size="sm">
            {loading
              ? 'Loading...'
              : `Showing ${sorted.length === 0 ? 0 : (page - 1) * pageSize + 1} to ${Math.min(
                  page * pageSize,
                  sorted.length
                )} of ${sorted.length}`}
          </Text>
          <Group spacing="xs">
            <Button size="xs" disabled={page===1} onClick={()=>setPage(page-1)}>
              Previous
            </Button>
            <Button size="xs" disabled={page===pageCount} onClick={()=>setPage(page+1)}>
              Next
            </Button>
          </Group>
        </Group>
      </Paper>
    </Box>
  );
}
