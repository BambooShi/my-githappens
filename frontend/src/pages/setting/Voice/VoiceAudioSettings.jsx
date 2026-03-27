import React, { useEffect, useState } from 'react';
import { Card, SegmentedControl, Select, Slider, Stack, Text, Title } from '@mantine/core';
import Cookies from 'js-cookie';
import { IconAlertCircle } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { getUserSettings, updateUserSettings } from '../../../services/settingService';
import styles from './VoiceAudioSettings.module.css';

const VOICE_LANGUAGES = [
	{ value: 'en', label: 'English (supported)' },
];

export default function VoiceAudioSettings() {
	const SETTING_LOCAL_KEYS = {
		noiseFiltering: 'noiseFiltering',
		transcriptionMode: 'transcriptionMode',
	};
	const settingsUserKey = Cookies.get('settingsUserKey') || 'anon';
	const getSettingStorageKey = (key) => `settings:${settingsUserKey}:${key}`;
	const hasToken = Boolean(Cookies.get('accessToken'));

	// Lazy initialize state from localStorage to avoid reset on refresh
	const [noiseFiltering, setNoiseFiltering] = useState(() => {
		const saved = Number(localStorage.getItem(getSettingStorageKey(SETTING_LOCAL_KEYS.noiseFiltering)));
		return !Number.isNaN(saved) && saved >= 0 && saved <= 100 ? saved : 60;
	});
	
	const [transcriptionMode, setTranscriptionMode] = useState(() => {
		const saved = localStorage.getItem(getSettingStorageKey(SETTING_LOCAL_KEYS.transcriptionMode));
		return ['fast', 'balanced', 'accurate'].includes(saved) ? saved : 'balanced';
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

				setNoiseFiltering(data.noise_filtering);
				setTranscriptionMode(data.transcription_mode);
			} catch (error) {
				notifications.show({
					title: 'Error Loading Voice Settings',
					message: error?.response?.data?.detail ||
							error?.response?.data?.error ||
							error?.message || 'Failed to load voice settings. Please refresh.',
					color: 'red',
					icon: <IconAlertCircle size={16} />,
				});
			}
		})();

		return () => {
			isMounted = false;
		};
	}, [hasToken]);

	useEffect(() => {
		localStorage.setItem(getSettingStorageKey(SETTING_LOCAL_KEYS.noiseFiltering), String(noiseFiltering));
		localStorage.setItem(getSettingStorageKey(SETTING_LOCAL_KEYS.transcriptionMode), transcriptionMode);
	}, [noiseFiltering, transcriptionMode]);

	useEffect(() => {
		if (!hydrated || !hasToken) return;

		const timeoutId = setTimeout(() => {
			updateUserSettings({
				noise_filtering: noiseFiltering,
				transcription_mode: transcriptionMode,
			}).catch((error) => {
				notifications.show({
					title: 'Error Syncing Voice Settings',
					message: error?.response?.data?.detail ||
							error?.response?.data?.error ||
							error?.message || 'Failed to sync voice settings. Please refresh.',
					color: 'red',
					icon: <IconAlertCircle size={16} />,
				});
			});
		}, 300);

		return () => clearTimeout(timeoutId);
	}, [noiseFiltering, transcriptionMode, hydrated, hasToken]);

	return (
		<Stack gap="md" className={styles.wrapper}>
			{/* Background noise filtering */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}>Background Noise Filtering</Title>
					<Text size="sm" c="dimmed">Adjust voice activity sensitivity to suppress ambient clinical noise.</Text>
					<Slider
						value={noiseFiltering}
						onChange={setNoiseFiltering}
						min={0}
						max={100}
						step={10}
						label={(value) => `${value}%`}
					/>
					<Text size="sm">Current sensitivity: {noiseFiltering}%</Text>
				</Stack>
			</Card>

            {/* Language settings */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="sm">
                    <Title order={5}>Language</Title>
                    <Text size="sm" c="dimmed">
                        Voice-to-text is currently configured for English audio input.
                    </Text>
                    <Select
                        label="Voice-to-Text Language"
                        data={VOICE_LANGUAGES}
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

			{/* Accuracy vs speed */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}>Transcription Mode</Title>
					<Text size="sm" c="dimmed">Choose a decoding profile based on speed vs transcript quality.</Text>
					<SegmentedControl
						value={transcriptionMode}
						onChange={setTranscriptionMode}
						data={[
							{ label: 'Fast', value: 'fast' },
							{ label: 'Balanced', value: 'balanced' },
							{ label: 'Accurate', value: 'accurate' },
						]}
					/>
				</Stack>
			</Card>
		</Stack>
	);
}