import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import { notifications } from '@mantine/notifications';

import DoctorArchive from '../pages/doctor/Archive/Archive.jsx';
import { getDoctorArchivedSessions } from '../services/api.js';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
	const actual = await vi.importActual('react-router-dom');
	return {
		...actual,
		useNavigate: () => mockNavigate,
	};
});

vi.mock('../services/api.js', () => ({
	getDoctorArchivedSessions: vi.fn(),
}));

vi.mock('@mantine/notifications', () => ({
	notifications: { show: vi.fn() },
}));

const archivePayload = {
	count: 2,
	results: [
		{
			sessionId: 91,
			queueEntryId: 201,
			patientUserId: 11,
			patientName: 'Jane Doe',
			checkInTime: '2026-03-21T10:00:00Z',
			dischargeDate: '2026-03-21T11:30:00Z',
			reasonForVisit: 'Chest pain',
			diagnosis: {
				primaryDiagnosis: 'Mild chest wall pain',
				clinicalImpression: 'Musculoskeletal strain',
			},
			prescriptionSummary: 'Ibuprofen 200mg',
			tags: [{ id: 1, label: 'Urgent', color: 'red' }],
		},
		{
			sessionId: 92,
			queueEntryId: 202,
			patientUserId: 12,
			patientName: 'John Smith',
			checkInTime: '2026-03-20T09:15:00Z',
			dischargeDate: '2026-03-20T10:00:00Z',
			reasonForVisit: 'Headache',
			diagnosis: {
				primaryDiagnosis: 'Migraine',
				clinicalImpression: 'Migraine without aura',
			},
			prescriptionSummary: 'Acetaminophen 500mg',
			tags: [{ id: 2, label: 'Follow-up', color: 'blue' }],
		},
	],
};

const renderDoctorArchive = () =>
	render(
		<MantineProvider>
			<MemoryRouter>
				<DoctorArchive />
			</MemoryRouter>
		</MantineProvider>
	);

describe('DoctorArchive', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		mockNavigate.mockReset();
		getDoctorArchivedSessions.mockResolvedValue({ data: archivePayload });
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	it('loads and renders archived session records', async () => {
		renderDoctorArchive();

		await waitFor(() => {
			expect(getDoctorArchivedSessions).toHaveBeenCalledWith(1, 8);
		});

		expect(await screen.findByText(/discharged sessions archive/i)).toBeInTheDocument();
		expect(screen.getByText('Jane Doe')).toBeInTheDocument();
		expect(screen.getByText('John Smith')).toBeInTheDocument();
		expect(screen.getByText(/chest pain/i)).toBeInTheDocument();
		expect(screen.getByText(/ibuprofen 200mg/i)).toBeInTheDocument();
		expect(screen.getByText(/2 results/i)).toBeInTheDocument();
	});

	it('filters archived sessions by search query', async () => {
		renderDoctorArchive();

		await screen.findByText('Jane Doe');

		fireEvent.change(
			screen.getByPlaceholderText(/search by patient name, session id, reason, diagnosis, or tags/i),
			{ target: { value: 'migraine' } }
		);

		expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument();
		expect(screen.getByText('John Smith')).toBeInTheDocument();
		expect(screen.getByText(/1 result/i)).toBeInTheDocument();
	});

	it('navigates to archive session details when view more is clicked', async () => {
		renderDoctorArchive();

		await screen.findByText('Jane Doe');

		fireEvent.click(screen.getAllByRole('button', { name: /view more/i })[0]);

		expect(mockNavigate).toHaveBeenCalledWith('/doctor/archive-session/201', {
			state: {
				patientUserId: 11,
				patientName: 'Jane Doe',
			},
		});
	});

	it('shows notification and empty state when archive load fails', async () => {
		getDoctorArchivedSessions.mockRejectedValueOnce({
			response: { data: { detail: 'Archive service unavailable' } },
		});

		renderDoctorArchive();

		await waitFor(() => {
			expect(notifications.show).toHaveBeenCalledWith(
				expect.objectContaining({
					title: 'Archive Load Failed',
					message: 'Archive service unavailable',
					color: 'red',
				})
			);
		});

		expect(await screen.findByText(/no discharged sessions found/i)).toBeInTheDocument();
	});
});
