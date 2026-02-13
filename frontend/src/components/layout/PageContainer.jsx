import React from 'react';
import { Box } from '@mantine/core';

export default function PageContainer({ children }) {
    return (
        <Box component="main" p="md">
            {children}
        </Box>
    )
}
