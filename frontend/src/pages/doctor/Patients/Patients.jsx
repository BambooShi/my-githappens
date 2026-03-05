import React, { useMemo } from 'react';
import { Table, Group, Text, Box, Title, Button, TextInput, Paper, Divider } from '@mantine/core';
import styles from './Patients.module.css';

// sample data - in practice this would come from an API
const patientRows = [
  {
    name: 'Amara Okafor',
    complaint: 'Chest pain',
    waitTime: '12m',
    assignedAt: new Date('2026-03-02T09:24:00'),
    urgent: false,
  },
  {
    name: 'John Doe',
    complaint: 'Headache',
    waitTime: '5m',
    assignedAt: new Date('2026-03-02T09:28:00'),
    urgent: true,
  },
  {
    name: 'Jane Smith',
    complaint: 'Fever',
    waitTime: '20m',
    assignedAt: new Date('2026-03-02T09:10:00'),
    urgent: false,
  },
  {
    name: 'Kofi Mensah',
    complaint: 'Shortness of breath',
    waitTime: '2m',
    assignedAt: new Date('2026-03-02T09:30:00'),
    urgent: true,
  },
];

export default function Patients() {
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const pageSize = 7;

  // sort with urgent first then by assign time ascending, and filter by search
  const sorted = useMemo(() => {
    return [...patientRows]
      .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => {
        if (a.urgent && !b.urgent) return -1;
        if (!a.urgent && b.urgent) return 1;
        return a.assignedAt - b.assignedAt;
      });
  }, [search]);

  const pageCount = Math.ceil(sorted.length / pageSize);
  const pagedRows = sorted.slice((page - 1) * pageSize, page * pageSize);

  function PatientDirectoryRow({ patient }) {
    const initials = patient.name
      .split(' ')
      .map((w) => w[0])
      .join('');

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
            {patient.waitTime}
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
          Showing { (page-1)*pageSize + 1 } to { Math.min(page*pageSize, sorted.length) } of {sorted.length}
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
