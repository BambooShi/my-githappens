import { useState } from 'react';
import { TextInput } from '@mantine/core';

/**
 * ValidatedTextInput
 *
 * Shows an inline error message below the field itself when the user blurs out of it.
 *
 * Design Pattern — Single-Responsibility / Encapsulation:
 *   The touched + validation state is managed entirely inside this component,
 *   so callers don't need extra local state (no `touched`, `formError`, etc.).
 *
 * Usage – required field:
 *   <ValidatedTextInput
 *     label="Task Description"
 *     required
 *     value={value}
 *     onChange={(e) => setValue(e.target.value)}
 *     validate={(v) => !v.trim() ? 'Task description is required.' : null}
 *   />
 */
export function ValidatedTextInput({
  validate,
  onBlur,
  onChange,
  error: externalError,
  ...rest
}) {
  const [internalError, setInternalError] = useState(null);

  function handleBlur(e) {
    if (validate) {
      setInternalError(validate(e.currentTarget.value) || null);
    }
    onBlur?.(e);
  }

  function handleChange(e) {
    // Clear the inline error as soon as the user starts correcting the field
    if (internalError) setInternalError(null);
    onChange?.(e);
  }

  return (
    <TextInput
      {...rest}
      onBlur={handleBlur}
      onChange={handleChange}
      // External error (e.g. from API response) takes precedence over blur error
      error={externalError || internalError}
    />
  );
}
