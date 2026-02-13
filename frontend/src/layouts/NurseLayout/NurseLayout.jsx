import React, { Suspense } from 'react';
import { AppShell, Container, Box, Divider } from '@mantine/core';
import { Outlet, useLocation } from 'react-router-dom';

import TopBar from '../../components/layout/TopBar/TopBar.jsx';
import LeftNavBar from '../../components/layout/LeftNavBar/LeftNavBar.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import PageContainer from '../../components/layout/PageContainer.jsx';
import styles from './NurseLayout.module.css';

export default function NurseLayout({ username = 'Sarah Jenkins, RN', station = 'Station 4 – ER' }) {
  const { pathname } = useLocation();

  const pageTitle = (() => {
    if (pathname.includes('/nurse/dashboard')) return 'Nurse Dashboard';
    if (pathname.includes('/nurse/scribe-hub')) return 'Scribe Hub';
    if (pathname.includes('/nurse/daily-queue')) return 'Daily Queue';
    if (pathname.includes('/nurse/patient-records')) return 'Patient Records';
    if (pathname.includes('/nurse/patients')) return 'Patients';
    if (pathname.includes('/nurse/emergency')) return 'Emergency Intake';
    return '';
  })();

  return (
    <AppShell
        navbar={{ width: 230, breakpoint: 'sm' }}
        header={{ height: 64 }}
        padding="md"
        withBorder
    >
        {/* Left navbar: below the top bar */}
        <AppShell.Navbar>
            <LeftNavBar />
        </AppShell.Navbar>

        {/* Top bar */}
        <AppShell.Header
            px="md"
            py="xs"
            className={styles.header}
        >
            <Container size="responsive" px={0}>
                <TopBar showSearch username={username} station={station} />
            </Container>
        </AppShell.Header>

        {/* Main content area */}
        <AppShell.Main>
            {/* page header + body */}
            <Container size="responsive" px="md">
                {pageTitle && <PageHeader title={pageTitle} />}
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