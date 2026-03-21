import React, { Suspense } from 'react';
import { AppShell, Container, Box, Divider } from '@mantine/core';
import { Outlet, useLocation } from 'react-router-dom';
import {
  IconLayoutDashboard,
  IconFileText,
  IconCalendarEvent,
  IconPhone,
} from '@tabler/icons-react';

import TopBar from '../../components/layout/TopBar/TopBar.jsx';
import LeftNavBar from '../../components/layout/LeftNavBar/LeftNavBar.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import PageContainer from '../../components/layout/PageContainer.jsx';
import { useUserIdentity } from '../../hooks/useUserIdentity.js';
import styles from './PatientLayout.module.css';

export default function PatientLayout() {
  const { pathname } = useLocation();
  const { displayName, subtitle } = useUserIdentity();

  const navItems = {
    main: [
      { to: '/patient/dashboard', label: 'Dashboard', icon: IconLayoutDashboard },
      { to: '/patient/medical-records', label: 'Medical Records', icon: IconFileText },
      { to: '/patient/appointments', label: 'Appointments', icon: IconCalendarEvent },
      { to: '/patient/messages', label: 'Messages', icon: IconPhone },
    ],
  };

  const pageTitle = (() => {
    if (pathname.includes('/patient/dashboard')) return 'Patient Dashboard';
    if (pathname.includes('/patient/medical-records')) return 'Medical Records';
    if (pathname.includes('/patient/appointments')) return 'Appointments';
    if (pathname.includes('/patient/messages')) return 'Messages';
    return '';
  })();

  return (
    <AppShell
        navbar={{ width: 230, breakpoint: 'sm' }}
        header={{ height: 64 }}
        padding="md"
        withBorder
        className={styles.appShell}
    >
        {/* Left navbar: below the top bar */}
        <AppShell.Navbar>
            <LeftNavBar items={navItems} />
        </AppShell.Navbar>

        {/* Top bar */}
        <AppShell.Header
            px="md"
            py="xs"
            className={styles.header}
        >
            <Container size="responsive" px={0}>
                <TopBar showSearch username={displayName} station={subtitle} />
            </Container>
        </AppShell.Header>

        {/* Main content area */}
        <AppShell.Main>
            {/* page header + body */}
            <Container size="responsive" px="md">
                {pageTitle && <PageHeader title={pageTitle}/>}
                <PageContainer>
                    <Suspense fallback={null /* TODO: add a Loader later */}>
                        <Outlet />
                    </Suspense>
                </PageContainer>
            </Container>
        </AppShell.Main>
    </AppShell>
  );
}