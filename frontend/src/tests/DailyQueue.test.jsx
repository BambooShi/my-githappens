import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import { notifications } from '@mantine/notifications';

import DoctorDailyQueue from '../pages/doctor/DailyQueue/DailyQueue.jsx';
import NurseDailyQueue from '../pages/nurse/DailyQueue/DailyQueue.jsx';
import { getUserLoginStatus } from '../services/api.js';
import { getDoctorQueue, getQueue } from '../services/queueService.js';
import { getAllDoctorAvailability } from '../services/doctorService.js';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
	const actual = await vi.importActual('react-router-dom');
	return {
		...actual,
		useNavigate: () => mockNavigate,
	};
});

vi.mock('../services/api.js', () => ({
	getUserLoginStatus: vi.fn(),
	transcribeAudio: vi.fn(),
}));

vi.mock('../services/queueService.js', () => ({
	addPatientTag: vi.fn(),
	assignToDoctor: vi.fn(),
	checkInPatient: vi.fn(),
	getDoctorQueue: vi.fn(),
	getPatientTags: vi.fn(),
	getQueue: vi.fn(),
	updatePatientTag: vi.fn(),
	updateQueueEntry: vi.fn(),
}));

vi.mock('../services/doctorService.js', () => ({
	getAllDoctorAvailability: vi.fn(),
}));

vi.mock('../services/patientService.js', () => ({
	searchPatients: vi.fn(),
}));

vi.mock('@mantine/notifications', () => ({
	notifications: { show: vi.fn() },
}));

// Queue entries matching the backend API shape used by queueAdapter.toUiPatient
const inServiceEntry = {
	id: 1,
	patient: 101,
	patient_name: 'Jane Doe',
	patient_username: 'janedoe',
	chief_complaint: 'Chest pain',
	status: 'in_service',
	priority: 'medium',
	assigned_doctor: 5,
	assigned_doctor_name: 'Dr. Smith',
	tags: [],
	check_in_time: '2026-03-21T10:00:00Z',
};

const checkedInEntry = {
	id: 2,
	patient: 102,
	patient_name: 'John Smith',
	patient_username: 'johnsmith',
	chief_complaint: 'Headache',
	status: 'checked_in',
	priority: 'low',
	assigned_doctor: null,
	assigned_doctor_name: null,
	tags: [],
	check_in_time: '2026-03-21T09:00:00Z',
};

const renderDoctorQueue = () =>
	render(
		<MantineProvider>
			<MemoryRouter>
				<DoctorDailyQueue />
			</MemoryRouter>
		</MantineProvider>
	);

const renderNurseQueue = () =>
	render(
		<MantineProvider>
			<MemoryRouter>
				<NurseDailyQueue />
			</MemoryRouter>
		</MantineProvider>
	);

// =====================================================================
// Doctor Daily Queue
// =====================================================================

describe('DoctorDailyQueue', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		mockNavigate.mockReset();
		getUserLoginStatus.mockResolvedValue({ data: { user_id: 5 } });
		getDoctorQueue.mockResolvedValue({ data: [inServiceEntry] });
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	it('displays the "My Assigned Patients" header and search input after loading', async () => {
		renderDoctorQueue();

		expect(await screen.findByText(/my assigned patients/i)).toBeInTheDocument();
		expect(screen.getByPlaceholderText(/search patients/i)).toBeInTheDocument();
	});

	it('loads and renders in-service patient cards', async () => {
		renderDoctorQueue();

		await waitFor(() => {
			expect(getDoctorQueue).toHaveBeenCalledWith(5);
		});

		expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
		expect(screen.getByText(/@janedoe/i)).toBeInTheDocument();
		expect(screen.getByText(/chest pain/i)).toBeInTheDocument();
		expect(screen.getByText(/my patients.*in progress/i)).toBeInTheDocument();
	});

	it('shows the in-progress badge count after queue loads', async () => {
		renderDoctorQueue();

		await screen.findByText('Jane Doe');

		expect(screen.getByText(/1 in progress/i)).toBeInTheDocument();
	});

	it('filters in-service patient cards by search query', async () => {
		const secondEntry = {
			...inServiceEntry,
			id: 2,
			patient: 102,
			patient_name: 'John Smith',
			patient_username: 'johnsmith',
			chief_complaint: 'Headache',
		};
		getDoctorQueue.mockResolvedValue({ data: [inServiceEntry, secondEntry] });
		renderDoctorQueue();

		await screen.findByText('Jane Doe');

		fireEvent.change(screen.getByPlaceholderText(/search patients/i), {
			target: { value: 'john' },
		});

		expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument();
		expect(screen.getByText('John Smith')).toBeInTheDocument();
	});

	it('navigates to the session page when "Start Session" is clicked', async () => {
		renderDoctorQueue();

		await screen.findByText('Jane Doe');

		fireEvent.click(screen.getByRole('button', { name: /start session/i }));

		expect(mockNavigate).toHaveBeenCalledWith('/doctor/sessions/1', {
			state: {
				queueEntryId: 1,
				patientUserId: 101,
				patientName: 'Jane Doe',
			},
		});
	});

	it('shows an error notification when the queue fails to load', async () => {
		getDoctorQueue.mockRejectedValue(new Error('Network error'));
		renderDoctorQueue();

		await waitFor(() => {
			expect(notifications.show).toHaveBeenCalledWith(
				expect.objectContaining({ color: 'red', title: 'Error Loading Queue' })
			);
		});
	});
});

// =====================================================================
// Nurse Daily Queue
// =====================================================================

describe('NurseDailyQueue', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		mockNavigate.mockReset();
		getQueue.mockResolvedValue({ data: [inServiceEntry, checkedInEntry] });
		getAllDoctorAvailability.mockResolvedValue({ data: { available_doctors: [] } });
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	it('displays "Global Intake" header and "Add Patient to Queue" button', async () => {
		renderNurseQueue();

		expect(await screen.findByText(/global intake/i)).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /add patient to queue/i })).toBeInTheDocument();
	});

	it('loads and renders patient cards across multiple status sections', async () => {
		renderNurseQueue();

		await waitFor(() => {
			expect(getQueue).toHaveBeenCalledTimes(1);
		});

		expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
		expect(screen.getByText('John Smith')).toBeInTheDocument();
		expect(screen.getByText(/assigned.*in progress/i)).toBeInTheDocument();
		expect(screen.getByText(/checked in \(ready for triage\)/i)).toBeInTheDocument();
	});

	it('shows status badge counts after queue loads', async () => {
		renderNurseQueue();

		await screen.findByText('Jane Doe');

		expect(screen.getByText(/1 checked in/i)).toBeInTheDocument();
		expect(screen.getByText(/1 in progress/i)).toBeInTheDocument();
	});

	it('filters patient cards by search query', async () => {
		renderNurseQueue();

		await screen.findByText('Jane Doe');

		fireEvent.change(screen.getByPlaceholderText(/search patients or doctors/i), {
			target: { value: 'john' },
		});

		expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument();
		expect(screen.getByText('John Smith')).toBeInTheDocument();
	});

	it('opens the check-in modal when "Add Patient to Queue" is clicked', async () => {
		renderNurseQueue();

		await screen.findByText(/global intake/i);

		fireEvent.click(screen.getByRole('button', { name: /add patient to queue/i }));

		expect(await screen.findByText(/check in patient/i)).toBeInTheDocument();
		expect(screen.getByText(/search patient by name or mrn/i)).toBeInTheDocument();
	});

	it('shows an error notification when the queue fails to load', async () => {
		getQueue.mockRejectedValue(new Error('Network error'));
		renderNurseQueue();

		await waitFor(() => {
			expect(notifications.show).toHaveBeenCalledWith(
				expect.objectContaining({ color: 'red', title: 'Error Loading Queue' })
			);
		});
	});
});
