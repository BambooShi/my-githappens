import React, { useEffect, useState } from 'react';
import { Card, Select, Slider, Stack, Switch, Text, Title } from '@mantine/core';
import styles from './AccessibilitySettings.module.css';

const APP_LANGUAGES = [
	{ value: 'en', label: 'English' },
	{ value: 'es', label: 'Spanish' },
	{ value: 'fr', label: 'French' },
	{ value: 'zh', label: 'Chinese (Simplified)' },
	{ value: 'ar', label: 'Arabic' },
];

export default function AccessibilitySettings() {
	const [fontSize, setFontSize] = useState(16);
	const [highContrastMode, setHighContrastMode] = useState(false);
	const [appLanguage, setAppLanguage] = useState('en');
	const [ocrLanguage, setOcrLanguage] = useState('auto');

    // TODO: Persist settings to localStorage or backend so they remain across sessions
	useEffect(() => {
		const root = document.documentElement;
		root.style.fontSize = `${fontSize}px`;
	}, [fontSize]);

	useEffect(() => {
		const root = document.documentElement;
		if (highContrastMode) {
			root.style.filter = 'contrast(1.2)';
			return;
		}
		root.style.filter = '';
	}, [highContrastMode]);

	return (
		<Stack gap="md" className={styles.wrapper}>
            {/* Font size setting */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}>Font Size</Title>
					<Text size="sm" c="dimmed">Increase or decrease text size across the app.</Text>
					<Slider
						value={fontSize}
						onChange={setFontSize}
						min={14}
						max={22}
						step={1}
						label={(value) => `${value}px`}
					/>
					<Text size="sm">Current size: {fontSize}px</Text>
				</Stack>
			</Card>

            {/* High contrast mode setting */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}>High Contrast Mode</Title>
					<Text size="sm" c="dimmed">Boost visual contrast for readability.</Text>
					<Switch
						checked={highContrastMode}
						onChange={(event) => setHighContrastMode(event.currentTarget.checked)}
						onLabel="On"
						offLabel="Off"
						label="Enable high contrast"
					/>
				</Stack>
			</Card>

            {/* Language settings */}
            {/* TODO: implement language translation */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="sm">
					<Title order={5}>Language</Title>
					<Text size="sm" c="dimmed">Choose UI language.</Text>
					<Select
						label="App Language"
						data={APP_LANGUAGES}
						value={appLanguage}
						onChange={(value) => setAppLanguage(value || 'en')}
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