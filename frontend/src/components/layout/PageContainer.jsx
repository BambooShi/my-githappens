import React from 'react';
import { Box } from '@mantine/core';

export default function PageContainer({ children }) {
    return (
        <Box component="main" p="0" w="100%" h="100%"
            style={{ 
                minHeight: 'calc(100vh - var(--app-shell-header-height, 0px) - (var(--app-shell-padding) * 2))',
                display: 'flex',
                flexDirection: 'column'
            }}>
            {children}
        </Box>
    )
}
