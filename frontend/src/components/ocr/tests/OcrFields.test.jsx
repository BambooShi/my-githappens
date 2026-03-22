import { render, screen, fireEvent } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { MantineProvider } from '@mantine/core';
import OcrFields from '../OcrFields';

const defaultProps = {
  editableText: { patient_name: "John Doe", dosage: { amount: "5mg" } },
  touchedFields: {},
  setEditableText: vi.fn(),
  setTouchedFields: vi.fn(),
  submitted: false,
  showReject: false,
  setShowReject: vi.fn(),
};

const renderComponent = (props) => render(
  <MantineProvider>
    <OcrFields {...props} />
  </MantineProvider>
);

test('renders labels correctly by formatting keys', () => {
  renderComponent(defaultProps);
  // patient_name should become PATIENT NAME
  expect(screen.getByText(/PATIENT NAME/i)).toBeInTheDocument();
});

test('stringifies object values in Textarea', () => {
  renderComponent(defaultProps);
  // The dosage object should be JSON stringified
  const textarea = screen.getByDisplayValue(/"amount": "5mg"/i);
  expect(textarea).toBeInTheDocument();
});

test('updates touchedFields and hides rejection on focus', () => {
  const setShowReject = vi.fn();
  const setTouchedFields = vi.fn();
  
  renderComponent({ ...defaultProps, showReject: true, setShowReject, setTouchedFields });

  const textarea = screen.getByDisplayValue("John Doe");
  fireEvent.focus(textarea);

  expect(setTouchedFields).toHaveBeenCalled();
  expect(setShowReject).toHaveBeenCalledWith(false);
});

test('calls setEditableText with parsed JSON when editing an object field', () => {
  const setEditableText = vi.fn();
  renderComponent({ ...defaultProps, setEditableText });

  const textarea = screen.getByDisplayValue(/"amount": "5mg"/i);
  
  fireEvent.change(textarea, { target: { value: '{"amount": "10mg"}' } });

  const updateFn = setEditableText.mock.calls[0][0];
  const result = updateFn(defaultProps.editableText);
  
  expect(result.dosage).toEqual({ amount: "10mg" });
});

test('highlights fields that have data but are not touched', () => {
  const singleFieldProps = {
    ...defaultProps,
    editableText: { patient_name: "John Doe" }, 
    touchedFields: { patient_name: false }
  };

  renderComponent(singleFieldProps);

  const label = screen.getByText(/PATIENT NAME/i);
  expect(label.textContent).toContain("(Review Required)");
});

test('shows error state when submitted and data exists but not touched', () => {
  const singleFieldProps = {
    ...defaultProps,
    editableText: { patient_name: "John Doe" },
    submitted: true,
    touchedFields: { patient_name: false }
  };

  renderComponent(singleFieldProps);

  expect(screen.getByText(/REQUIRED REVIEW/i)).toBeInTheDocument();
});

