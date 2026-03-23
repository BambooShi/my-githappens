import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { MantineProvider } from '@mantine/core';
import FileUploader from '../FileUploader';

const renderComponent = (props) => render(
  <MantineProvider>
    <FileUploader {...props} />
  </MantineProvider>
);

const defaultProps = {
  handleUpload: vi.fn(),
  setFileType: vi.fn(),
  setShowReject: vi.fn(),
  setShowSuccess: vi.fn(),
  openRef: { current: vi.fn() },
  loading: false,
  fileType: '',
  showReject: false,
  showSuccess: false,
  errorMessage: '',
  patientId: null,
};

test('shows error Alert when showReject is true', () => {
  renderComponent({ 
    ...defaultProps, 
    showReject: true, 
    errorMessage: 'Invalid file' 
  });
  
  expect(screen.getByText(/Upload Rejected/i)).toBeInTheDocument();
  expect(screen.getByText(/Invalid file/i)).toBeInTheDocument();
});

test('shows success Alert with patientId when showSuccess is true', () => {
  renderComponent({ 
    ...defaultProps, 
    showSuccess: true, 
    patientId: '123' 
  });
  
  expect(screen.getByText(/Successfully added note to patient with ID 123/i)).toBeInTheDocument();
});

test('shows Loader when loading is true', () => {
  const { container } = renderComponent({ ...defaultProps, loading: true });
  
  const loader = container.querySelector('.mantine-Loader-root');
  expect(loader).toBeInTheDocument();
});

test('triggers handleUpload on file drop', async () => {
  renderComponent(defaultProps);
  
  const file = new File(['test'], 'test.png', { type: 'image/png' });
  const input = document.querySelector('input[type="file"]');
  
  fireEvent.change(input, { target: { files: [file] } });
  
  await waitFor(() => {
    expect(defaultProps.handleUpload).toHaveBeenCalled();
  });
});

test('clears success message after timeout', async () => {
  vi.useFakeTimers();
  const setShowSuccess = vi.fn();
  
  renderComponent({ ...defaultProps, showSuccess: true, setShowSuccess });
  
  act(() => {
    vi.advanceTimersByTime(2000);
  });
  
  expect(setShowSuccess).toHaveBeenCalledWith(false);
  vi.useRealTimers();
});