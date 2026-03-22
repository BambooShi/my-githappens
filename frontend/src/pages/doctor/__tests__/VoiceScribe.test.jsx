import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import VoiceScribePage from '../VoiceScribe.jsx';

vi.mock('../../../components/common/VoiceScribe', () => ({
  VoiceScribe: () => <div>Mock Doctor VoiceScribe</div>,
}));

describe('Doctor VoiceScribe page', () => {
  it('renders shared VoiceScribe component', () => {
    render(<VoiceScribePage />);
    expect(screen.getByText('Mock Doctor VoiceScribe')).toBeInTheDocument();
  });
});
