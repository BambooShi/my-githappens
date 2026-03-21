import React, { useState } from 'react';
import { Card, SegmentedControl, Select, Stack, Switch, Text, Title } from '@mantine/core';
import styles from './OCRSettings.module.css';

const OCR_LANGUAGES = [
	{ value: 'default', label: 'Current App Language' },
	{ value: 'en', label: 'English' },
	{ value: 'es', label: 'Spanish' },
	{ value: 'fr', label: 'French' },
	{ value: 'zh', label: 'Chinese (Simplified)' },
];

export default function OCRSettings() {
	const [imageQuality, setImageQuality] = useState('high');
    const [ocrLanguage, setOcrLanguage] = useState('default');
	const [overlayExtractedText, setOverlayExtractedText] = useState(false);

	return (
		<Stack gap="md" className={styles.wrapper}>
            {/* Image quality settings */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}>Image Quality</Title>
					<Text size="sm" c="dimmed">Choose low quality for faster uploads on slow Wi-Fi.</Text>
					<SegmentedControl
						value={imageQuality}
						onChange={setImageQuality}
						data={[
							{ label: 'High', value: 'high' },
							{ label: 'Low', value: 'low' },
						]}
					/>
				</Stack>
			</Card>

            {/* Language settings */}
            {/* TODO: implement OCR language switch */}
            <Card withBorder radius="md" p="lg">
                <Stack gap="sm">
                    <Title order={5}>Language</Title>
                    <Text size="sm" c="dimmed">Choose OCR detection language.</Text>
                    <Select
                        label="OCR Language Detection"
                        data={OCR_LANGUAGES}
                        value={ocrLanguage}
                        onChange={(value) => setOcrLanguage(value || 'default')}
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

            {/* Overlay extracted text setting */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}>Overlay Extracted Text</Title>
					<Text size="sm" c="dimmed">Show OCR text directly on top of the image.</Text>
					<Switch
						checked={overlayExtractedText}
						onChange={(event) => setOverlayExtractedText(event.currentTarget.checked)}
						label={overlayExtractedText ? 'Overlay on image' : 'Show in separate box'}
					/>
				</Stack>
			</Card>
		</Stack>
	);
}