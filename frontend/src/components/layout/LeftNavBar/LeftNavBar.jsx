import React from 'react';
import { Stack, NavLink, Box, Divider, Button } from '@mantine/core';
import { Link, useLocation } from 'react-router-dom';
import styles from './LeftNavBar.module.css';

/**
 * LeftNavBar (Sidebar)
 * - Full-height vertical nav bar on the left
 * - Active link highlights based on current path
 * - Generic component that accepts items configuration
 * @param {Object} items - Navigation configuration
 * @param {Array} items.main - Array of main navigation items { to, label, icon }
 * @param {Object} [items.footer] - Optional footer button { to, label, icon, color }
 */
export default function LeftNavBar({ items }) {
  const { pathname } = useLocation();

  const isActive = (to) => pathname === to || pathname.startsWith(to + '/');
  
  return (
    <Box h="100%" p="sm" className={styles.root}>
      {/* Main section */}
      <Stack gap={4} className={styles.main}>
        {items.main.map(({ to, label, icon: Icon }) => (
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
      {items.footer && (
        <>
          <Divider my="sm" />
          <Button
            fullWidth
            leftSection={<items.footer.icon size={18} />}
            color={items.footer.color || 'blue'}
            variant="light"
            radius="md"
            component={Link}
            to={items.footer.to}
          >
            {items.footer.label}
          </Button>
        </>
      )}
    </Box>
  );
}