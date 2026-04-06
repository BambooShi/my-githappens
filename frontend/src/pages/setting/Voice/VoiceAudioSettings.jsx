import React, { useEffect, useState } from 'react';
import { Alert, Card, SegmentedControl, Select, Slider, Stack, Text, Title } from '@mantine/core';
import Cookies from 'js-cookie';
import { IconClock } from '@tabler/icons-react';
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

	// Lazy initialize state from localStorage to avoid reset on refresh
	const [noiseFiltering, setNoiseFiltering] = useState(() => {
		const saved = Number(localStorage.getItem(getSettingStorageKey(SETTING_LOCAL_KEYS.noiseFiltering)));
		return !Number.isNaN(saved) && saved >= 0 && saved <= 100 ? saved : 60;
	});
	
	const [transcriptionMode, setTranscriptionMode] = useState(() => {
		const saved = localStorage.getItem(getSettingStorageKey(SETTING_LOCAL_KEYS.transcriptionMode));
		return ['fast', 'balanced', 'accurate'].includes(saved) ? saved : 'balanced';
	});
	
	useEffect(() => {
		localStorage.setItem(getSettingStorageKey(SETTING_LOCAL_KEYS.noiseFiltering), String(noiseFiltering));
		localStorage.setItem(getSettingStorageKey(SETTING_LOCAL_KEYS.transcriptionMode), transcriptionMode);
	}, [noiseFiltering, transcriptionMode]);

	return (
		<Stack gap="md" className={styles.wrapper}>
			<Alert
				icon={<IconClock size={16} />}
				title="Coming Soon"
				color="orange"
				radius="md"
			>
				Voice transcription integration is coming soon. These settings will be
				applied to voice processing in a future release and are not yet active.
			</Alert>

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
						disabled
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
						disabled
					/>
				</Stack>
			</Card>
		</Stack>
	);
}