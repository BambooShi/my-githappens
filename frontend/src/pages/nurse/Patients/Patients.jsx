import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
import {
  getPatientProfiles,
} from '../../../services/api.js';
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
    userId: entry.user ?? null,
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
  const navigate = useNavigate();
  const [rowsData, setRowsData] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const pageSize = 7;

  const navigatePatientRegistration = () => {
    navigate('/nurse/register');
  };

  const navigatePatientProfile = (patient) => {
    const targetId = patient.userId ?? patient.id;
    if (!targetId) {
      return;
    }
    navigate(`/nurse/patient-profile/${targetId}`, {
      state: {
        selectedPatientUserId: targetId,
        selectedPatientName: patient.name,
      },
    });
  };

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
      <Table.Tr
        className={styles.tableBodyRow}
        style={{ cursor: 'pointer' }}
        onClick={() => navigatePatientProfile(patient)}
      >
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
      <Button
        variant="light"
        color="blue"
        leftSection={<IconPlus size={16} />}
        onClick={navigatePatientRegistration}
        mb="sm"
      >
        Register New Patient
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
