import React, { useState } from 'react';
import { Card, Select, Slider, Stack, Text, Title } from '@mantine/core';
import styles from './VoiceAudioSettings.module.css';

const VOICE_LANGUAGES = [
	{ value: 'default', label: 'Current App Language' },
	{ value: 'en', label: 'English' },
	{ value: 'es', label: 'Spanish' },
	{ value: 'fr', label: 'French' },
	{ value: 'zh', label: 'Chinese (Simplified)' },
];

export default function VoiceAudioSettings() {
	const [speechRate, setSpeechRate] = useState(1);
	const [voiceLanguage, setVoiceLanguage] = useState('default');

	return (
		<Stack gap="md" className={styles.wrapper}>
            {/* Speech rate setting */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}>Speech Rate</Title>
					<Text size="sm" c="dimmed">Control how fast extracted text is read aloud.</Text>
					<Slider
						value={speechRate}
						onChange={setSpeechRate}
						min={0.5}
						max={2}
						step={0.1}
						label={(value) => `${value.toFixed(1)}x`}
					/>
					<Text size="sm">Current rate: {speechRate.toFixed(1)}x</Text>
				</Stack>
			</Card>

            {/* Language settings */}
            {/* TODO: implement voice-to-text language switch */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="sm">
                    <Title order={5}>Language</Title>
                    <Text size="sm" c="dimmed">Choose voice-to-text language.</Text>
                    <Select
                        label="Voice-to-Text Language"
                        data={VOICE_LANGUAGES}
                        value={voiceLanguage}
                        onChange={(value) => setVoiceLanguage(value || 'default')}
                        allowDeselect={false}
						classNames={{
							label: styles.selectLabel,
							input: styles.selectInput,
							dropdown: styles.selectDropdown,
							option: styles.selectOption,
						}}
                    />
                </Stack>
            </Card>
		</Stack>
	);
}