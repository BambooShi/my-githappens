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
  Menu,
  Divider,
  Switch,
  Button,
  Modal,
} from '@mantine/core';
import { useMantineColorScheme } from '@mantine/core';
import { IconBell, IconHistory, IconSun, IconMoon, IconSearch, IconMedicalCross, IconSettings, IconLogout, IconX } from '@tabler/icons-react';
import styles from './TopBar.module.css';
import { useNavigate } from 'react-router-dom';
import { notifications } from '@mantine/notifications';

/**
 * TopBar
 * - Minimal header bar:
 *   - Optional search input on the left (aligned with PatientDashboard vibe)
 *   - Lightweight actions on the right (notifications, history, theme toggle, user)
 * - No heavy borders; relies on AppShell.Header's border from the layout.
 *
 * Props (optional):
 * - showSearch: Optional boolean (default false) - optionally shows a small search input
 * - showTitle: Optional boolean (default false) - optionally shows the page title
 * - pageTitle: Optional string (default '') - the title to display when showTitle is true
 */
export default function TopBar({ showSearch = false, showTitle = false, pageTitle = '', showBackButton = false, username = 'Sarah Jenkins, RN', station = 'Station 4 – ER' }) {
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const toggleScheme = () => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark');

    const navigate = useNavigate();
    const userRole = Cookies.get('userRole'); // Get user role from cookie
    const [isShiftOnline, setIsShiftOnline] = useState(true);
    const [menuOpened, setMenuOpened] = useState(false);

    const roleLabel = userRole
        ? userRole.charAt(0).toUpperCase() + userRole.slice(1)
        : 'User';

    function navigateToHome() {
        if (userRole) {
            navigate(`/${userRole}`);
        } else {
            navigate('/');
        }
    }

    function navigateToProfile() {
        setMenuOpened(false);
        navigate(`/${userRole}/profile`);
    }

    function navigateToSettings() {
        setMenuOpened(false);
        navigate(`/setting`);
    }

    function navigateToDashboard() {
        setMenuOpened(false);
        navigate(`/${userRole}/dashboard`);
    }

    function handleLogout() {
        Cookies.remove('accessToken');
        Cookies.remove('userRole');
        navigate('/');
    }

  const confirmLogout = () => {
    // Clear cookies and navigate on confirmed logout
    Cookies.remove('accessToken');
    Cookies.remove('userRole');
    setLogoutModalOpen(false);
    navigate('/');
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
            {showTitle && (
                <Text fw={600} size="lg" className={styles.pageTitle}>
                    {pageTitle}
                </Text>
            )}
        </Group>

        {/* Right: Other items */}
        <Group gap="xs" wrap="nowrap" className={styles.actionsGroup}>
            {showBackButton ? (
                <Button aria-label="Close Settings" onClick={navigateToDashboard} rightSection={<IconX size={18} />}>
                    Close Settings
                </Button>
            ) : (
                <>
                    <ActionIcon variant="subtle" aria-label="Notifications">
                        <IconBell size={18} />
                    </ActionIcon>
                    <ActionIcon variant="subtle" aria-label="Activity history">
                        <IconHistory size={18} />
                    </ActionIcon>
                    <ActionIcon variant="subtle" onClick={toggleScheme} aria-label="Toggle color scheme">
                        {colorScheme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
                    </ActionIcon>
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
                        <Menu
                            position="bottom-end"
                            shadow="md"
                            width={280}
                            withArrow
                            offset={8}
                            opened={menuOpened}
                            onChange={setMenuOpened}
                        >
                            <Menu.Target>
                                <ActionIcon
                                    variant="subtle"
                                    aria-label="Open profile menu"
                                    radius="xl"
                                    className={styles.avatarAction}
                                >
                                    <Avatar
                                        size={28}
                                        radius="xl"
                                        src="{/* switch to actual user avatar source*/}"
                                        alt="User avatar"
                                    />
                                    <VisuallyHidden>Open profile menu</VisuallyHidden>
                                </ActionIcon>
                            </Menu.Target>

                            <Menu.Dropdown className={styles.profileMenuDropdown}>
                                <Box className={styles.profileMenuHeader}>
                                    <Text fw={700} size="sm" c="var(--mantine-color-text)">
                                        {username}
                                    </Text>
                                    <Text size="xs" c="dimmed">
                                        {roleLabel}
                                    </Text>
                                </Box>

                                <Divider my="xs" />

                                <Button
                                    fullWidth
                                    variant="light"
                                    size="xs"
                                    onClick={navigateToProfile}
                                >
                                    View Profile
                                </Button>

                                <Group justify="space-between" mt="sm" grow>
                                    <Button
                                        variant="outline"
                                        size="xs"
                                        leftSection={<IconSettings size={14} />}
                                        onClick={navigateToSettings}
                                    >
                                        Settings
                                    </Button>
                                    <Button
                                        variant="light"
                                        color="red"
                                        size="xs"
                                        leftSection={<IconLogout size={14} />}
                                        onClick={handleLogout}
                                    >
                                        Logout
                                    </Button>
                                </Group>
                            </Menu.Dropdown>
                        </Menu>
                    </Group>
                </>
            )}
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
