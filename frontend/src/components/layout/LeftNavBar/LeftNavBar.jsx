import React from 'react';
import { Stack, NavLink, Box, Group, Text, Divider, Button, ThemeIcon } from '@mantine/core';
import { Link, useLocation } from 'react-router-dom';
import styles from './LeftNavBar.module.css';
import {
  IconLayoutDashboard,
  IconMicrophone2,
  IconListDetails,
  IconFileDescription,
  IconUsersGroup,
  IconAmbulance,
} from '@tabler/icons-react';

/**
 * LeftNavBar (Sidebar)
 * - Full-height vertical nav bar on the left
 * - Active link highlights based on current path
 */
export default function LeftNavBar() {
  const { pathname } = useLocation();

  const items = [
    { to: '/nurse/dashboard', label: 'Dashboard', icon: IconLayoutDashboard },
    { to: '/nurse/scribe-hub', label: 'Scribe Hub', icon: IconMicrophone2 },
    { to: '/nurse/daily-queue', label: 'Daily Queue', icon: IconListDetails },
    { to: '/nurse/patient-records', label: 'Patient Records', icon: IconFileDescription },
    { to: '/nurse/patients', label: 'Patients', icon: IconUsersGroup },
  ];

  const isActive = (to) => pathname === to || pathname.startsWith(to + '/');
  
  return (
    <Box h="100%" p="sm" className={styles.root}>
        {/* Main section */}
      <Stack gap={4} className={styles.main}>
            {items.map(({ to, label, icon: Icon }) => (
                <NavLink
                    key={to}
                    component={Link}
                    to={to}
                    active={isActive(to)}
                    leftSection={<Icon size={18} />}
                    label={label}
                    variant="light"
                    px="sm"
                    radius="sm"
                    aria-current={isActive(to) ? 'page' : undefined}
                />
            ))}
        </Stack>

        {/* Footer section (fixed to bottom) */}
        <Divider my="sm" />
        <Button
            fullWidth
            leftSection={<IconAmbulance size={18} />}
            color="red"
            variant="light"
            radius="md"
            component={Link}
            to="/nurse/emergency"
        >
            Emergency Intake
        </Button>
    </Box>
  );
}