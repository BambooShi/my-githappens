import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import VoiceScribePage from '../VoiceScribe.jsx';

vi.mock('../../../components/common/NurseScribeHub', () => ({
  NurseScribeHub: () => <div>Mock Nurse VoiceScribe</div>,
}));

describe('Nurse VoiceScribe page', () => {
  it('renders shared VoiceScribe component', () => {
    render(<VoiceScribePage />);
    expect(screen.getByText('Mock Nurse VoiceScribe')).toBeInTheDocument();
  });
});
