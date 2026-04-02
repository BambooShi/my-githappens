import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import StatusPill, { StatusBadgeGroup, StatusPillCompact, StatusPillWithIcon } from '../StatusPill.jsx';

function renderWithTheme(ui) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

describe('StatusPill', () => {
  it('renders known queue, priority, and availability statuses', () => {
    renderWithTheme(
      <>
        <StatusPill type="queue" status="checked_in" showTooltip={false} />
        <StatusPill type="priority" status="high" showTooltip={false} />
        <StatusPill type="availability" status="busy" showTooltip={false} />
      </>
    );

    expect(screen.getByText('Checked In')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('Busy')).toBeInTheDocument();
  });

  it('returns null and warns for unknown status combinations', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { container } = renderWithTheme(
      <StatusPill type="queue" status="mystery" showTooltip={false} />
    );

    expect(container.querySelector('span')).toBeNull();
    expect(screen.queryByText(/mystery/i)).not.toBeInTheDocument();
    expect(warnSpy).toHaveBeenCalledWith('Unknown status: type="queue", status="mystery"');

    warnSpy.mockRestore();
  });

  it('calls click handler and renders the compact and grouped variants', () => {
    const onClick = vi.fn();

    renderWithTheme(
      <>
        <StatusPill
          type="queue"
          status="completed"
          showTooltip={false}
          onClick={onClick}
        />
        <StatusPillCompact type="queue" status="ready_discharge" />
        <StatusPillWithIcon type="priority" status="critical" />
        <StatusBadgeGroup
          statuses={[
            { type: 'queue', status: 'assigned' },
            { type: 'availability', status: 'offline' },
          ]}
        />
      </>
    );

    fireEvent.click(screen.getByText('Completed'));
    expect(onClick).toHaveBeenCalled();

    expect(screen.getByText('Ready for Discharge')).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('Assigned')).toBeInTheDocument();
    expect(screen.getByText('Offline')).toBeInTheDocument();
  });
});