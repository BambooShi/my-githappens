import React from 'react';
import { Box } from '@mantine/core';
import styles from './TopBar/TopBar.module.css';

export default function PageContainer({ children }) {
    return (
        <Box component="main" p="0" w="100%" h="100%" className={styles.root}
            style={{ 
                minHeight: 'calc(100vh - var(--app-shell-header-height, 0px) - (var(--app-shell-padding) * 2))',
                display: 'flex',
                flexDirection: 'column'
            }}>
            {children}
        </Box>
    )
}
