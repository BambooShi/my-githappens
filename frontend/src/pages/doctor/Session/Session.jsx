import React from 'react';
import { Alert, Box, Button, Group, Stack, Tabs, Text, Title } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import PatientProfilePage from '../../patient/Profile/PatientProfile.jsx';

export default function DoctorSession() {
  const navigate = useNavigate();
  const { queueEntryId } = useParams();
  const location = useLocation();

  const patientName = location.state?.patientName;
  const patientUserId = location.state?.patientUserId;

  return (
    <Stack gap="md">

      <Box>
        <Title size="m">
          Queue Entry {queueEntryId}
          {patientName ? ` - ${patientName}` : ''}
        </Title>
      </Box>

      <Group>
        <Button
          variant="subtle"
          color="blue"
          size="sm"
          px={0}
          onClick={() => navigate('/doctor/daily-queue')}
        >
          {'< Back to Daily Queue'}
        </Button>
      </Group>

      <Tabs defaultValue="profile" variant="outline" radius="md">
        <Tabs.List>
          <Tabs.Tab value="profile">1. Profile</Tabs.Tab>
          <Tabs.Tab value="consultation">2. Consultation</Tabs.Tab>
          <Tabs.Tab value="diagnose">3. Diagnose &amp; Prescribe</Tabs.Tab>
          <Tabs.Tab value="finish">4. Finish Session</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="profile" pt="md">
          {patientUserId ? (
            <PatientProfilePage patientIdOverride={patientUserId} />
          ) : (
            <Alert icon={<IconInfoCircle size={16} />} color="yellow" variant="light" title="Missing patient context">
              Unable to load the patient profile because no patient ID was provided from the queue entry.
            </Alert>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="consultation" pt="md">
          <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light" title="Coming soon">
            Consultation will be implemented later.
          </Alert>
        </Tabs.Panel>

        <Tabs.Panel value="diagnose" pt="md">
          <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light" title="Coming soon">
            Diagnose &amp; Prescribe will be implemented later.
          </Alert>
        </Tabs.Panel>

        <Tabs.Panel value="finish" pt="md">
          <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light" title="Coming soon">
            Finish Session will be implemented later.
          </Alert>
        </Tabs.Panel>
      </Tabs>



    </Stack>
  );
}
