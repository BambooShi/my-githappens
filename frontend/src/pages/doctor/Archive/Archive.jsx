import React, { useEffect, useState } from 'react';
import {
	Badge,
	Box,
	Button,
	Center,
	Group,
	Loader,
	Paper,
	Pagination,
	Stack,
	Text,
	TextInput,
	Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconAlertCircle, IconCalendarStats, IconCheck, IconEye, IconNotes, IconSearch } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { getDoctorArchivedSessions } from '../../../services/api.js';

const PAGE_SIZE = 8;

const formatDateTime = (value) => {
	if (!value) return '—';
	try {
		return new Date(value).toLocaleString([], {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});
	} catch {
		return '—';
	}
};

export default function DoctorArchive() {
	const navigate = useNavigate();

	const [records, setRecords] = useState([]);
	const [loading, setLoading] = useState(true);
	const [activePage, setActivePage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [searchQuery, setSearchQuery] = useState('');

	const loadArchive = async (page = 1) => {
		setLoading(true);
		try {
			const response = await getDoctorArchivedSessions(page, PAGE_SIZE);
			const payload = response?.data ?? {};
			const count = Number(payload.count ?? 0);
			setRecords(Array.isArray(payload.results) ? payload.results : []);
			setTotalPages(Math.max(1, Math.ceil(count / PAGE_SIZE)));
		} catch (error) {
			notifications.show({
				title: 'Archive Load Failed',
				message:
					error?.response?.data?.detail ||
					'Unable to load discharged patient sessions right now.',
				color: 'red',
				icon: <IconAlertCircle size={16} />,
			});
			setRecords([]);
			setTotalPages(1);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		loadArchive(activePage);
	}, [activePage]);

	const filteredRecords = records.filter((record) => {
		const query = searchQuery.toLowerCase();
		return (
			(record.patientName?.toLowerCase() || '').includes(query) ||
			(record.sessionId?.toString() || '').includes(query) ||
			(record.reasonForVisit?.toLowerCase() || '').includes(query) ||
			(record?.diagnosis?.primaryDiagnosis?.toLowerCase() || '').includes(query) ||
			(record?.diagnosis?.clinicalImpression?.toLowerCase() || '').includes(query) ||
			(record.tags ?? []).some((tag) => tag.label?.toLowerCase().includes(query))
		);
	});

	return (
		<Stack gap="xl">
			<Box>
				<Group justify="space-between" align="center" mb="md">
					<Text size="sm" c="dimmed">
						Discharged Sessions Archive
					</Text>
				</Group>

				<TextInput
					placeholder="Search by patient name, session ID, reason, diagnosis, or tags..."
					leftSection={<IconSearch size={16} />}
					value={searchQuery}
					onChange={(e) => setSearchQuery(e.currentTarget.value)}
					mb="md"
				/>

				<Group gap="lg">
					<Badge
						variant="light"
						color="blue"
						size="lg"
						radius="md"
						fw={900}
						leftSection={<IconCalendarStats size={12} />}
					>
						{filteredRecords.length} {filteredRecords.length === 1 ? 'Result' : 'Results'}
					</Badge>
				</Group>
			</Box>

			{loading ? (
				<Center py="xl">
					<Loader />
				</Center>
			) : (
				<>
					{records.length === 0 ? (
						<Center py="xl">
							<Stack align="center" gap="sm">
								<IconNotes size={48} color="gray" />
								<Text c="dimmed" size="lg" fw={600}>
									No discharged sessions found
								</Text>
								<Text c="dimmed" size="sm">
									Completed sessions will appear here.
								</Text>
							</Stack>
						</Center>
					) : filteredRecords.length === 0 ? (
						<Center py="xl">
							<Stack align="center" gap="sm">
								<IconSearch size={48} color="gray" />
								<Text c="dimmed" size="lg" fw={600}>
									No results match your search
								</Text>
								<Text c="dimmed" size="sm">
									Try adjusting your search terms
								</Text>
							</Stack>
						</Center>
					) : (
						<Stack gap="sm">
							{filteredRecords.map((record) => (
								<Paper key={record.sessionId} p="lg" withBorder radius="lg">
									<Stack gap="sm">
										<Group justify="space-between" align="flex-start">
											<Stack gap={2}>
												<Title order={5}>{record.patientName || 'Unknown Patient'}</Title>
												<Text size="xs" c="dimmed">Session #{record.sessionId}</Text>
											</Stack>
											<Badge color="green" variant="light" leftSection={<IconCheck size={12} />}>
												Discharged
											</Badge>
										</Group>

										<Group gap="xl" wrap="wrap">
											<Box>
												<Text size="xs" tt="uppercase" fw={700} c="dimmed">Check-In Time</Text>
												<Text size="sm">{formatDateTime(record.checkInTime)}</Text>
											</Box>
											<Box>
												<Text size="xs" tt="uppercase" fw={700} c="dimmed">Discharge Date</Text>
												<Text size="sm">{formatDateTime(record.dischargeDate)}</Text>
											</Box>
										</Group>

										<Box>
											<Text size="xs" tt="uppercase" fw={700} c="dimmed">Reason for Visit</Text>
											<Text size="sm">{record.reasonForVisit || '—'}</Text>
										</Box>

										<Box>
											<Text size="xs" tt="uppercase" fw={700} c="dimmed">Tags</Text>
											<Group gap="xs" mt={4}>
												{(record.tags ?? []).length > 0 ? (
													(record.tags ?? []).map((tag) => (
														<Badge key={tag.id} color={tag.color || 'blue'} variant="light">
															{tag.label}
														</Badge>
													))
												) : (
													<Text size="sm" c="dimmed">No tags</Text>
												)}
											</Group>
										</Box>

										<Box>
											<Text size="xs" tt="uppercase" fw={700} c="dimmed">Diagnosis</Text>
											<Text size="sm">
												{record?.diagnosis?.primaryDiagnosis ||
													record?.diagnosis?.clinicalImpression ||
													'—'}
											</Text>
										</Box>

										<Box>
											<Text size="xs" tt="uppercase" fw={700} c="dimmed">Prescription</Text>
											<Text size="sm">{record.prescriptionSummary || '—'}</Text>
										</Box>

										<Group justify="flex-end">
											<Button
												size="xs"
												leftSection={<IconEye size={16} />}
												onClick={() =>
													navigate(`/doctor/archive-session/${record.queueEntryId}`, {
														state: {
															patientUserId: record.patientUserId,
															patientName: record.patientName,
														},
													})
												}
											>
												View More
											</Button>
										</Group>
									</Stack>
								</Paper>
							))}
						</Stack>
					)}

					<Group justify="center">
						<Pagination
							value={activePage}
							onChange={setActivePage}
							total={totalPages}
							mt="md"
						/>
					</Group>
				</>
			)}
		</Stack>
	);
}
