import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import { VoiceScribe } from '../VoiceScribe.jsx';
import { transcribeAudio } from '../../../services/api';

vi.mock('../../../services/api', () => ({
  transcribeAudio: vi.fn(),
  api: {},
}));

const mockTranscribeAudio = vi.mocked(transcribeAudio);

function renderScribe() {
  return render(
    <MantineProvider>
      <VoiceScribe />
    </MantineProvider>
  );
}

describe('VoiceScribe', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: {
        query: vi.fn().mockResolvedValue({ state: 'granted' }),
      },
    });

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(),
      },
    });

    global.MediaRecorder = class {
      constructor() {
        this.ondataavailable = null;
        this.onstop = null;
      }

      start() {}

      stop() {
        this.ondataavailable?.({ data: new Blob(['audio'], { type: 'audio/wav' }), size: 5 });
        this.onstop?.();
      }
    };
  });

  it('renders core screen sections', () => {
    renderScribe();

    expect(screen.getByText(/post-examination voice scribe/i)).toBeInTheDocument();
    expect(screen.getByText(/assigning note to/i)).toBeInTheDocument();
    expect(screen.getByText(/transcribed text/i)).toBeInTheDocument();
    expect(screen.getByText(/click to begin voice transcription/i)).toBeInTheDocument();
  });

  it('opens discard modal and clears transcribed text after confirm', async () => {
    renderScribe();

    const textarea = screen.getByPlaceholderText(/your transcribed text will appear here/i);
    fireEvent.change(textarea, { target: { value: 'Draft transcript' } });
    expect(screen.getByRole('button', { name: /finalize record/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /discard/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^discard$/i })).toBeInTheDocument();
    });

    const discardButtons = screen.getAllByRole('button', { name: /^discard$/i });
    fireEvent.click(discardButtons[discardButtons.length - 1]);

    await waitFor(() => {
      expect(screen.queryByText(/discard transcription\?/i)).not.toBeInTheDocument();
    });
    expect(screen.getByDisplayValue('')).toBeInTheDocument();
  });

  it('shows recording confirmation when starting with existing text', async () => {
    renderScribe();

    const textarea = screen.getByPlaceholderText(/your transcribed text will appear here/i);
    fireEvent.change(textarea, {
      target: { value: 'Existing note' },
    });

    expect(screen.getByRole('button', { name: /finalize record/i })).toBeInTheDocument();

    fireEvent.click(screen.getByTitle(/start recording/i));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /continue recording/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /start new recording/i })).toBeInTheDocument();
  });

  it('shows permission error when microphone access is denied', async () => {
    navigator.mediaDevices.getUserMedia.mockRejectedValue(new Error('denied'));

    renderScribe();

    fireEvent.click(screen.getByTitle(/start recording/i));

    await waitFor(() => {
      expect(screen.getByText(/failed to start recording/i)).toBeInTheDocument();
    });
  });

  it('records, transcribes, and finalizes a note successfully', async () => {
    const stopTrack = vi.fn();
    navigator.mediaDevices.getUserMedia.mockResolvedValue({
      getTracks: () => [{ stop: stopTrack }],
    });
    mockTranscribeAudio.mockResolvedValue({ data: { text: 'Transcribed clinical note' } });

    renderScribe();

    fireEvent.click(screen.getByTitle(/start recording/i));

    await waitFor(() => {
      expect(screen.getByTitle(/stop recording/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle(/stop recording/i));

    await waitFor(() => {
      expect(screen.getByDisplayValue(/transcribed clinical note/i)).toBeInTheDocument();
    });

    expect(stopTrack).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /finalize record/i }));

    await waitFor(() => {
      expect(screen.getByText(/successfully added voice note/i)).toBeInTheDocument();
    });
  });
});
