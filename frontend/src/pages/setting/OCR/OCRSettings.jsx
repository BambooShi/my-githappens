import React, { useEffect, useState } from 'react';
import { Card, Select, Stack, Switch, Text, Title } from '@mantine/core';
import Cookies from 'js-cookie';
import { IconAlertCircle } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { getUserSettings, updateUserSettings } from '../../../services/settingService';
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
	const hasToken = Boolean(Cookies.get('accessToken'));

	// Lazy initialize state from localStorage to avoid reset on refresh
	const [lowLightEnhancement, setLowLightEnhancement] = useState(() => {
		const saved = localStorage.getItem(getSettingStorageKey(SETTING_LOCAL_KEYS.lowLightMode));
		return saved !== null ? saved === 'true' : true;
	});
	
	const [hydrated, setHydrated] = useState(false);

	useEffect(() => {
		// If no stored values in localStorage, they were initialized to defaults above
		// This effect just handles backend sync when authenticated

		if (!hasToken) {
			setHydrated(true);
			return;
		}

		setHydrated(true); // Mark as hydrated right away since we loaded from localStorage

		let isMounted = true;
		(async () => {
			try {
				const { data } = await getUserSettings();
				if (!isMounted) return;
				setLowLightEnhancement(data.low_light_mode);
			} catch (error) {
			    notifications.show({
					title: 'Error Loading OCR Settings',
					message: error?.response?.data?.detail ||
							error?.response?.data?.error ||
							error?.message || 'Failed to load ocr-related settings. Please refresh.',
					color: 'red',
					icon: <IconAlertCircle size={16} />,
				});	
			}
		})();

		return () => {
			isMounted = false;
		};
	}, [hasToken]);

	// Persist low-light mode to localStorage when change occur
	useEffect(() => {
		localStorage.setItem(getSettingStorageKey(SETTING_LOCAL_KEYS.lowLightMode), String(lowLightEnhancement));
	}, [lowLightEnhancement]);

	// Sync with backend when changes occur
	useEffect(() => {
		if (!hydrated || !hasToken) return;

		const timeoutId = setTimeout(() => {
			updateUserSettings({
				low_light_mode: lowLightEnhancement,
			}).catch((error) => {
			    notifications.show({
					title: 'Error Syncing OCR Settings',
					message: error?.response?.data?.detail ||
							error?.response?.data?.error ||
							error?.message || 'Failed to sync ocr-related settings. Please refresh.',
					color: 'red',
					icon: <IconAlertCircle size={16} />,
				});
			});
		}, 300);

		return () => clearTimeout(timeoutId);
	}, [lowLightEnhancement, hydrated, hasToken]);

	return (
		<Stack gap="md" className={styles.wrapper}>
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
					/>
				</Stack>
			</Card>
		</Stack>
	);
}