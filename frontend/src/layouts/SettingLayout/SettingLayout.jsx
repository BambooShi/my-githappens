import React, { Suspense } from 'react';
import { AppShell, Container, Box, Divider } from '@mantine/core';
import { Outlet, useLocation } from 'react-router-dom';
import {
  IconAccessible,
  IconScanTraces,
  IconMicrophone
} from '@tabler/icons-react';

import TopBar from '../../components/layout/TopBar/TopBar.jsx';
import LeftNavBar from '../../components/layout/LeftNavBar/LeftNavBar.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import PageContainer from '../../components/layout/PageContainer.jsx';
import { useUserIdentity } from '../../hooks/useUserIdentity.js';
import styles from './SettingLayout.module.css';

export default function SettingLayout() {
  const { pathname } = useLocation();
  const { displayName, subtitle } = useUserIdentity();

  const navItems = {
    main: [
      { to: '/setting/accessibility', label: 'Accessibility Settings', icon: IconAccessible },
      { to: '/setting/ocr', label: 'Scanning & OCR Settings', icon: IconScanTraces },
      { to: '/setting/voice', label: 'Voice & Audio Settings', icon: IconMicrophone },
    ],
    footer: null, // No footer item for settings page
  };

  const pageTitle = (() => {
    if (pathname.includes('/setting/accessibility')) return 'Accessibility Settings';
    if (pathname.includes('/setting/ocr')) return 'Scanning & OCR Settings';
    if (pathname.includes('/setting/voice')) return 'Voice & Audio Settings';
    return '';
  })();

  return (
    <AppShell
        navbar={{ width: 230, breakpoint: 'sm' }}
        header={{ height: 64 }}
        padding={0}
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
                <TopBar showTitle pageTitle="Settings" showBackButton username={displayName} station={subtitle} />
            </Container>
        </AppShell.Header>

        {/* Main content area */}
        <AppShell.Main>
            {/* page header + body */}
            {pageTitle && <PageHeader title={pageTitle} />}
            <PageContainer>
                <Suspense fallback={null /* TODO: add a Loader later */}>
                    <Outlet />
                </Suspense>
            </PageContainer>
        </AppShell.Main>
    </AppShell>
  );
}