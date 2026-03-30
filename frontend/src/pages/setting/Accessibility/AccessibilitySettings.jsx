import React, { useEffect, useState } from 'react';
import { Card, Select, Slider, Stack, Switch, Text, Title } from '@mantine/core';
import { FormattedMessage, useIntl } from 'react-intl';
import Cookies from 'js-cookie';
import { IconAlertCircle } from '@tabler/icons-react';
import { useLanguage } from '../../../i18n';
import { notifications } from '@mantine/notifications';
import { getUserSettings, updateUserSettings } from '../../../services/settingService';
import styles from './AccessibilitySettings.module.css';

export default function AccessibilitySettings() {
	const intl = useIntl();
	const { locale, setLocale, supportedLocales } = useLanguage();

	const APP_LANGUAGES = [
		{ value: 'en', label: intl.formatMessage({ id: 'language.english', defaultMessage: 'English' }) },
		{ value: 'fr', label: intl.formatMessage({ id: 'language.french', defaultMessage: 'French' }) },
		{ value: 'ha', label: intl.formatMessage({ id: 'language.hausa', defaultMessage: 'Hausa' }) },
	];
	const SETTING_LOCAL_KEYS = {
		fontSize: 'fontSize',
		highContrast: 'highContrast',
	}
	const settingsUserKey = Cookies.get('settingsUserKey') || 'anon';
	const getSettingStorageKey = (key) => `settings:${settingsUserKey}:${key}`;
	const hasToken = Boolean(Cookies.get('accessToken'));

	// Lazy initialize state from localStorage to avoid reset on refresh
	const [fontSize, setFontSize] = useState(() => {
		const saved = Number(localStorage.getItem(getSettingStorageKey(SETTING_LOCAL_KEYS.fontSize)));
		return !Number.isNaN(saved) && saved >= 14 && saved <= 22 ? saved : 16;
	});
	
	const [highContrastMode, setHighContrastMode] = useState(() => {
		const saved = localStorage.getItem(getSettingStorageKey(SETTING_LOCAL_KEYS.highContrast));
		return saved !== null ? saved === 'true' : false;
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

				setFontSize(data.font_size);
				setHighContrastMode(data.high_contrast_mode);

				// Do not override a valid locale already chosen in this browser session.
				const savedAppLocale = localStorage.getItem('appLocale');
				const hasValidSavedLocale = savedAppLocale && supportedLocales.includes(savedAppLocale);
				if (!hasValidSavedLocale && supportedLocales.includes(data.language)) {
					setLocale(data.language);
				}
			} catch (error) {
				notifications.show({
					title: 'Error Loading Settings',
					message: error?.response?.data?.detail ||
							error?.response?.data?.error ||
							error?.message || 'Failed to load settings. Please refresh.',
					color: 'red',
					icon: <IconAlertCircle size={16} />,
				});
			}
		})();

		return () => {
			isMounted = false;
		};
	}, [hasToken, setLocale, supportedLocales]);

	// persist font size to localStorage and apply CSS filter when change occur
	useEffect(() => {
		const root = document.documentElement;
		root.style.fontSize = `${fontSize}px`;
		localStorage.setItem(getSettingStorageKey(SETTING_LOCAL_KEYS.fontSize), fontSize);
	}, [fontSize]);

	// persist high contrast mode to localStorage and apply CSS filter when change occur
	useEffect(() => {
		const root = document.documentElement;
		if (highContrastMode) {
			root.style.filter = 'contrast(1.2)';
		} else {
			root.style.filter = '';
		}
		localStorage.setItem(getSettingStorageKey(SETTING_LOCAL_KEYS.highContrast), highContrastMode);
	}, [highContrastMode]);

	// Sync with backend when changes occur
	useEffect(() => {
		if (!hydrated || !hasToken) return;

		const timeoutId = setTimeout(() => {
			updateUserSettings({
				font_size: fontSize,
				high_contrast_mode: highContrastMode,
				language: locale,
			}).catch((error) => {
				notifications.show({
					title: 'Error Syncing Settings',
					message: error?.response?.data?.detail ||
							error?.response?.data?.error ||
							error?.message || 'Failed to sync settings. Please refresh.',
					color: 'red',
					icon: <IconAlertCircle size={16} />,
				});
			});
		}, 300);

		return () => clearTimeout(timeoutId);
	}, [fontSize, highContrastMode, locale, hydrated, hasToken]);

	return (
		<Stack gap="md" className={styles.wrapper}>
            {/* Font size setting */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}><FormattedMessage id="settings.accessibility.fontSize.title" defaultMessage="Font Size" /></Title>
					<Text size="sm" c="dimmed"><FormattedMessage id="settings.accessibility.fontSize.desc" defaultMessage="Increase or decrease text size across the app." /></Text>
					<Slider
						value={fontSize}
						onChange={setFontSize}
						min={14}
						max={22}
						step={1}
						label={(value) => `${value}px`}
					/>
					<Text size="sm">
						{intl.formatMessage(
							{ id: 'settings.accessibility.fontSize.current', defaultMessage: 'Current size: {size}px' },
							{ size: fontSize }
						)}
					</Text>
				</Stack>
			</Card>

            {/* High contrast mode setting */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="xs">
					<Title order={5}><FormattedMessage id="settings.accessibility.highContrast.title" defaultMessage="High Contrast Mode" /></Title>
					<Text size="sm" c="dimmed"><FormattedMessage id="settings.accessibility.highContrast.desc" defaultMessage="Boost visual contrast for readability." /></Text>
					<Switch
						checked={highContrastMode}
						onChange={(event) => setHighContrastMode(event.currentTarget.checked)}
						onLabel="On"
						offLabel="Off"
						label={intl.formatMessage({ id: 'settings.accessibility.highContrast.toggle', defaultMessage: 'Enable high contrast' })}
					/>
				</Stack>
			</Card>

            {/* Language settings */}
            {/* TODO: implement language translation */}
			<Card withBorder radius="md" p="lg">
				<Stack gap="sm">
					<Title order={5}><FormattedMessage id="settings.accessibility.language.title" defaultMessage="Language" /></Title>
					<Text size="sm" c="dimmed"><FormattedMessage id="settings.accessibility.language.desc" defaultMessage="Choose UI language." /></Text>
					<Text size="xs" c="dimmed">
						<FormattedMessage
							id="settings.accessibility.language.subtitle"
							defaultMessage="Coming soon: language support is currently a demo and only works in Settings."
						/>
					</Text>
					<Select
						label={intl.formatMessage({ id: 'settings.accessibility.language.label', defaultMessage: 'App Language' })}
						data={APP_LANGUAGES}
						value={locale}
						onChange={(value) => setLocale(value || 'en')}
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