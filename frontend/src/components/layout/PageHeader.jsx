import React from 'react';
import { Group, Title, Text, Box } from '@mantine/core';

/**
 * PageHeader
 * A simple page-local heading component.
 * 
 * @param {string} title - The main heading text for the page.
 * @param {string} subtitle - Optional secondary line below the title.
 * @param {ReactNode} rightSlot - Optional React node to be displayed on the right side of the header.
 */
export default function PageHeader({ title, subtitle, rightSlot }) {
  return (
    <Box component="section" aria-labelledby="page-heading" mb="md">
        <Group justify="space-between" align="flex-end" wrap="nowrap"> 
            <div>
                <Title id="page-heading" order={1} fw={800}>
                    {title}
                </Title>
                {/* Conditionally render the subtitle if provided */}
                {subtitle ? (
                    <Text c="dimmed" size="sm" mt={4}>
                        {subtitle}            
                    </Text>
                ) : null}        
            </div>        
            {/* Right-aligned slot for other page-level components/buttons/objects */}        
            {rightSlot || null}
        </Group>
    </Box>
  );
}
