import React, { Suspense } from 'react';
import { AppShell, Container, Box } from '@mantine/core';
import { Outlet, useLocation } from 'react-router-dom';
import {
  IconLayoutDashboard,
  IconCalendarStats,
  IconUsers,
  IconMicrophone2,
  IconArchive,
  IconChartCandle
} from '@tabler/icons-react';

import TopBar from '../../components/layout/TopBar/TopBar.jsx';
import LeftNavBar from '../../components/layout/LeftNavBar/LeftNavBar.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import PageContainer from '../../components/layout/PageContainer.jsx';
import { useUserIdentity } from '../../hooks/useUserIdentity.js';
import styles from './DoctorLayout.module.css';

export default function DoctorLayout() {
  const { pathname } = useLocation();
  const { displayName, subtitle } = useUserIdentity();

  const navItems = {
    main: [
      { to: '/doctor/dashboard', label: 'Dashboard', icon: IconLayoutDashboard },
      { to: '/doctor/daily-queue', label: 'Daily Queue', icon: IconCalendarStats },
      { to: '/doctor/availability', label: 'Availability', icon: IconChartCandle },
      { to: '/doctor/patients', label: 'Patients', icon: IconUsers },
      { to: '/doctor/voice-scribe', label: 'Voice Scribe', icon: IconMicrophone2 },
      { to: '/doctor/archive', label: 'Archive', icon: IconArchive },
    ],
  };

  const pageTitle = (() => {
    if (pathname.includes('/doctor/dashboard')) return 'Doctor Dashboard';
    if (pathname.includes('/doctor/daily-queue')) return 'Daily Queue';
    if (pathname.includes('/doctor/sessions/')) return 'Patient Assessment';
    if (pathname.includes('/doctor/availability')) return 'Availability';
    if (pathname.includes('/doctor/patients')) return 'Patients';
    if (pathname.includes('/doctor/voice-scribe')) return 'Voice Scribe';
    if (pathname.includes('/doctor/archive')) return 'Archive';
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
          <TopBar username={displayName} station={subtitle} />
        </Container>
      </AppShell.Header>

      {/* Main content area */}
      <AppShell.Main>
        {/* page header + body */}
        <Container size="responsive" px="md">
          {pageTitle && !pathname.includes('/doctor/dashboard') && <PageHeader title={pageTitle} />}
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
