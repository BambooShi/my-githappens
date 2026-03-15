import React, { use } from 'react';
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
} from '@mantine/core';
import { useMantineColorScheme } from '@mantine/core';
import { IconBell, IconHistory, IconSun, IconMoon, IconSearch, IconMedicalCross } from '@tabler/icons-react';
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

    const logoutUser = () => {
        // Clear cookies or local storage as needed
        // For example, if using cookies:
        Cookies.remove('accessToken');
        Cookies.remove('userRole');
        navigateToHome();
    };

    return (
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
            {/* Temp button to log out */}
            <ActionIcon variant="subtle" onClick={logoutUser} aria-label="Log out">
                <Text size={10}>Log out</Text>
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
  );
}
