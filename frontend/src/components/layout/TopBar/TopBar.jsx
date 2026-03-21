import React, { useState } from 'react';
import Cookies from 'js-cookie';
import {
  Group,
  ActionIcon,
  Text,
  Box,
  Avatar,
  VisuallyHidden,
  Input,
  ThemeIcon,
  Modal,
  Button,
} from '@mantine/core';
import { useMantineColorScheme } from '@mantine/core';
import { IconBell, IconHistory, IconSun, IconMoon, IconSearch, IconMedicalCross, IconLogout } from '@tabler/icons-react';
import styles from './TopBar.module.css';
import { useNavigate } from 'react-router-dom';

/**
 * TopBar
 * - Minimal header bar:
 *   - Optional search input on the left (aligned with PatientDashboard vibe)
 *   - Lightweight actions on the right (notifications, history, theme toggle, user)
 * - No heavy borders; relies on AppShell.Header's border from the layout.
 *
 * Props (optional):
 * - showSearch: Optional boolean (default false) - optionally shows a small search input
 */
export default function TopBar({ showSearch = false, username = 'Sarah Jenkins, RN', station = 'Station 4 – ER' }) {
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const toggleScheme = () => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark');

  const navigate = useNavigate();
  const userRole = Cookies.get('userRole'); // Get user role from cookie

  function navigateToHome() {
    navigate('/');
  }

  function navigateToProfile() {
    navigate(`/${userRole}/profile`);
  }

  const confirmLogout = () => {
    // Clear cookies and navigate on confirmed logout
    Cookies.remove('accessToken');
    Cookies.remove('userRole');
    setLogoutModalOpen(false);
    navigateToHome();
  };

  const handleLogoutClick = () => {
    setLogoutModalOpen(true);
  };

    return (
    <>
    <Group h="100%" px="md" justify="space-between" wrap="nowrap" className={styles.root}>
        {/* Left: Logo and brand name */}
        <Group gap="xs" wrap="nowrap" className={styles.logoGroup} onClick={navigateToHome} style={{ cursor: 'pointer' }}>
            <ThemeIcon variant="light" color="blue" radius="md" size="lg">
            <IconMedicalCross size={20} />
            </ThemeIcon>
            <Text fw={800} size="md" className={styles.brandText}>
                {import.meta.env.VITE_APP_NAME || 'OneClick-Med'}
            </Text>
        </Group>

        {/* Center: Optional search bar */}
        <Group gap="xs" wrap="nowrap" className={styles.searchGroup}>
            {showSearch && (
                <Input
                    leftSection={<IconSearch size={16} aria-hidden="true" />}
                    placeholder="Search patients by name or ID..."
                    size="sm"
                    ml="sm"
                    visibleFrom="sm"
                    classNames={{ root: styles.searchRoot, wrapper: styles.searchWrapper, input: styles.searchInput }}
                    aria-label="Search"
                />
            )}
        </Group>

        {/* Right: Other items */}
        <Group gap="xs" wrap="nowrap" className={styles.actionsGroup}>
            {/* Logout button */}
            <ActionIcon variant="subtle" onClick={handleLogoutClick} aria-label="Log out">
                <IconLogout size={18} />
            </ActionIcon>
            <ActionIcon variant="subtle" aria-label="Notifications">
                <IconBell size={18} />
            </ActionIcon>
            <ActionIcon variant="subtle" aria-label="Activity history">
                <IconHistory size={18} />
            </ActionIcon>
            <ActionIcon variant="subtle" onClick={toggleScheme} aria-label="Toggle color scheme">
                {colorScheme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
            </ActionIcon>

            <Group gap="xs" wrap="nowrap">
                {/* Name+Role block is visible from sm and up to keep it compact on mobile */}
                <Box visibleFrom="sm" ta="right">
                    <Text size="xs" fw={700}>
                        {username}
                    </Text>
                    <Text size="xs" c="dimmed">
                        {station}
                    </Text>
                </Box>
                <ActionIcon
                    variant="subtle"
                    aria-label="Open profile menu"
                    radius="xl"
                    className={styles.avatarAction}
                    onClick={navigateToProfile}
                >
                    <Avatar
                        size={28}
                        radius="xl"
                        src="{/* switch to actual user avatar source*/}"
                        alt="User avatar"
                    />
                    <VisuallyHidden>Open profile menu</VisuallyHidden>
                </ActionIcon>
            </Group>
        </Group>
    </Group>

        {/* Logout Confirmation Modal */}
        <Modal
          opened={logoutModalOpen}
          onClose={() => setLogoutModalOpen(false)}
          title="Confirm Logout"
          centered
          classNames={{
            content: styles.darkModalContent,
            header: styles.darkModalHeader,
            title: styles.darkModalTitle,
            body: styles.darkModalBody,
          }}
        >
          <Text size="sm" mb="lg">
            Are you sure you want to log out? You'll need to log in again to access your dashboard.
          </Text>
          <Group justify="flex-end" gap="sm">
            <Button variant="subtle" onClick={() => setLogoutModalOpen(false)}>
              Cancel
            </Button>
            <Button color="red" onClick={confirmLogout}>
              Logout
            </Button>
          </Group>
        </Modal>
    </>
    );
}
