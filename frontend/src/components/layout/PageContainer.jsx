import React from 'react';
import { Box } from '@mantine/core';
import styles from './TopBar/TopBar.module.css';

export default function PageContainer({ children }) {
    return (
        <Box component="main" p="md" className={styles.root}>
            {children}
        </Box>
    )
}
