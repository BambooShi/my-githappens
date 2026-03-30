import React, { useEffect, useState } from 'react';
import { Alert, Card, Select, Stack, Switch, Text, Title } from '@mantine/core';
import Cookies from 'js-cookie';
import { IconClock } from '@tabler/icons-react';
import styles from './OCRSettings.module.css';

const OCR_LANGUAGES = [
	{ value: 'en', label: 'English (supported)' },
];

export default function OCRSettings() {
	const SETTING_LOCAL_KEYS = {
		lowLightMode: 'lowLightMode',
	};
	const settingsUserKey = Cookies.get('settingsUserKey') || 'anon';
	const getSettingStorageKey = (key) => `settings:${settingsUserKey}:${key}`;

	// Lazy initialize state from localStorage to avoid reset on refresh
	const [lowLightEnhancement, setLowLightEnhancement] = useState(() => {
		const saved = localStorage.getItem(getSettingStorageKey(SETTING_LOCAL_KEYS.lowLightMode));
		return saved !== null ? saved === 'true' : true;
	});
	
	// Persist low-light mode to localStorage when change occur
	useEffect(() => {
		localStorage.setItem(getSettingStorageKey(SETTING_LOCAL_KEYS.lowLightMode), String(lowLightEnhancement));
	}, [lowLightEnhancement]);

	return (
		<Stack gap="md" className={styles.wrapper}>
			<Alert
				icon={<IconClock size={16} />}
				title="Coming Soon"
				color="orange"
				radius="md"
			>
				OCR integration is coming soon. These settings will be applied to OCR
				processing in a future release and are not yet active.
			</Alert>

			{/* Language settings — Display only, not persisted */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="sm">
                    <Title order={5}>Language</Title>
					<Text size="sm" c="dimmed">
						OCR is currently configured for English only in this release.
					</Text>
                    <Select
                        label="OCR Language Detection"
                        data={OCR_LANGUAGES}
						value="en"
                        allowDeselect={false}
						disabled
						classNames={{
							label: styles.selectLabel,
							input: styles.selectInput,
							dropdown: styles.selectDropdown,
							option: styles.selectOption,
						}}
                    />
                </Stack>
            </Card>

			{/* Low-light enhancement */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}>Low-Light Enhancement</Title>
					<Text size="sm" c="dimmed">Improve OCR on dim photos and shadows from bedside capture.</Text>
					<Switch
						checked={lowLightEnhancement}
						onChange={(event) => setLowLightEnhancement(event.currentTarget.checked)}
						label={lowLightEnhancement ? 'Enhanced contrast enabled' : 'Standard processing'}
						disabled
					/>
				</Stack>
			</Card>
		</Stack>
	);
}