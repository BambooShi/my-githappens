import React, { useEffect, useMemo } from 'react';
import { Table, Group, Text, Box, Title, Button, TextInput, Paper, Divider } from '@mantine/core';
import { getPatientDirectoryEntries } from '../../../services/api.js';
import styles from './Patients.module.css';

function formatWaitTime(admittedAt) {
  if (!admittedAt) return '—';
  const admittedDate = new Date(admittedAt);
  if (Number.isNaN(admittedDate.getTime())) return '—';

  const nowMs = Date.now();
  let diffMs = nowMs - admittedDate.getTime();

  if (diffMs < 0) {
    const timezoneOffsetMs = new Date().getTimezoneOffset() * 60000;
    const correctedDiffMs = nowMs - (admittedDate.getTime() - timezoneOffsetMs);
    if (correctedDiffMs >= 0) {
      diffMs = correctedDiffMs;
    }
  }

  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;

  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

function mapEntryToRow(entry) {
  const firstName = entry.first_name || '';
  const lastName = entry.last_name || '';
  const fullName = `${firstName} ${lastName}`.trim();

  return {
    id: entry.id,
    name: fullName || 'Unknown Patient',
    complaint: entry.complaint,
    admittedAt: new Date(entry.admitted_at),
    urgent: entry.urgent,
  };
}

export default function Patients() {
  const [rowsData, setRowsData] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [, setWaitTimeTick] = React.useState(0);
  const pageSize = 7;

  async function loadDirectoryEntries() {
    try {
      setLoading(true);
      const response = await getPatientDirectoryEntries();
      setRowsData(response.data.map(mapEntryToRow));
    } catch (error) {
      console.error('Failed to load patient directory entries:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDirectoryEntries();
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setWaitTimeTick((prev) => prev + 1);
    }, 60000);

    return () => clearInterval(intervalId);
  }, []);

  // sort with urgent first then by assign time ascending, and filter by search
  const sorted = useMemo(() => {
    return [...rowsData]
      .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => {
        if (a.urgent && !b.urgent) return -1;
        if (!a.urgent && b.urgent) return 1;
        return a.admittedAt - b.admittedAt;
      });
  }, [rowsData, search]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pagedRows = sorted.slice((page - 1) * pageSize, page * pageSize);

  function PatientDirectoryRow({ patient }) {
    const initials = patient.name
      .split(' ')
      .map((w) => w[0])
      .join('');
    const waitTime = formatWaitTime(patient.admittedAt);

    return (
      <Table.Tr className={`${styles.tableBodyRow} ${patient.urgent ? styles.urgentRow : ''}`}>
        <Table.Td>
          <Group className={styles.avatarCell} spacing="sm">
            <Box className={styles.avatarInitials}>{initials}</Box>
            <Text fw={600}>{patient.name}</Text>
          </Group>
        </Table.Td>
        <Table.Td>
          <Text size="sm" c="dimmed">
            {patient.complaint}
          </Text>
        </Table.Td>
        <Table.Td className={styles.centerCol}>
          <Text size="sm" fw={600}>
            {waitTime}
          </Text>
        </Table.Td>
        <Table.Td className={styles.centerCol}>
          {patient.urgent && <span className={styles.urgentBadge}>URGENT</span>}
        </Table.Td>
        <Table.Td className={styles.centerCol}>
          <Button size="xs" variant="filled" color="blue">
            Start Session
          </Button>
        </Table.Td>
      </Table.Tr>
    );
  }

  const rows = pagedRows.map((p, idx) => (
    <PatientDirectoryRow key={(page-1)*pageSize + idx} patient={p} />
  ));

  return (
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
                  Complaint
                </Text>
              </Table.Th>
              <Table.Th className={styles.centerCol}>
                <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                  Wait Time
                </Text>
              </Table.Th>
              <Table.Th className={styles.centerCol}>
                <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                  Urgent
                </Text>
              </Table.Th>
              <Table.Th className={styles.centerCol}>
                <Text size="xs" c="dimmed" fw={800} tt="uppercase">
                  Action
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
  );
}
