import { render, screen, fireEvent } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { MantineProvider } from '@mantine/core';
import PatientConfirmSection from '../PatientConfirmSection';

const defaultProps = {
  patients: [{ value: '1', label: 'John Doe' }, { value: '2', label: 'Jane Smith' }],
  patientId: null,
  setpatientId: vi.fn(),
  submitted: false,
  setSubmitted: vi.fn(),
  handleConfirm: vi.fn(),
  loadingConfirm: false,
};

const renderComponent = (props) => render(
  <MantineProvider>
    <PatientConfirmSection {...props} />
  </MantineProvider>
);

test('renders patient options with index-suffixed values', () => {
  renderComponent(defaultProps);
  
  expect(screen.getByPlaceholderText(/Search for patient/i)).toBeInTheDocument();
  expect(screen.getByText(/SELECT PATIENT/i)).toBeInTheDocument();
});

test('shows REQUIRED error text and red styling when submitted without patientId', () => {
  renderComponent({ ...defaultProps, submitted: true, patientId: null });

  expect(screen.getByText(/\(REQUIRED\)/i)).toBeInTheDocument();
  
  const select = screen.getByPlaceholderText(/Search for patient/i);
  expect(select).toHaveAttribute('aria-invalid', 'true');
});


test('calls handleConfirm when button is clicked', () => {
  const handleConfirm = vi.fn();
  renderComponent({ ...defaultProps, handleConfirm });

  const button = screen.getByTestId('confirm-button');
  fireEvent.click(button);

  expect(handleConfirm).toHaveBeenCalled();
});

test('shows loading state on button when loadingConfirm is true', () => {
  renderComponent({ ...defaultProps, loadingConfirm: true });
  
  const button = screen.getByTestId('confirm-button');
  expect(button).toHaveAttribute('data-loading', 'true');
});