import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import NotificationPanel from '../components/layout/NotificationPanel';
const mocks = vi.hoisted(() => ({
  list: vi.fn(), markRead: vi.fn(), markAllRead: vi.fn(), useSocket: vi.fn(),
}));
vi.mock('../api/endpoints', () => ({ notificationsApi: { list: mocks.list, markRead: mocks.markRead, markAllRead: mocks.markAllRead } }));
vi.mock('../context/SocketContext', () => ({ useSocket: mocks.useSocket }));
vi.mock('../components/common/ui', () => ({ StatusBadge: ({ value }) => <span>{value}</span> }));
describe('NotificationPanel interactions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useSocket.mockReturnValue({ lastEvent: null });
    mocks.list.mockResolvedValue({ data: { data: [{ id: 'n1', title: 'New login', message: 'Review access', severity: 'high', isRead: false, createdAt: '2026-12-29T09:00:00Z' }], unreadCount: 1 } });
    mocks.markRead.mockResolvedValue({});
    mocks.markAllRead.mockResolvedValue({});
  });
  it('loads notifications when opened and reports unread count', async () => {
    const onUnreadChange = vi.fn();
    render(<NotificationPanel open onClose={vi.fn()} onUnreadChange={onUnreadChange} />);
    expect(await screen.findByText('New login')).toBeTruthy();
    expect(onUnreadChange).toHaveBeenCalledWith(1);
  });
  it('marks a selected unread notification as read', async () => {
    render(<NotificationPanel open onClose={vi.fn()} />);
    fireEvent.click(await screen.findByText('New login'));
    await waitFor(() => expect(mocks.markRead).toHaveBeenCalledWith('n1'));
  });
  it('marks all notifications as read and resets unread count', async () => {
    const onUnreadChange = vi.fn();
    render(<NotificationPanel open onClose={vi.fn()} onUnreadChange={onUnreadChange} />);
    fireEvent.click(await screen.findByText('Mark all read'));
    await waitFor(() => expect(mocks.markAllRead).toHaveBeenCalled());
    expect(onUnreadChange).toHaveBeenCalledWith(0);
  });
  it('does not render the panel when closed', () => {
    render(<NotificationPanel open={false} onClose={vi.fn()} />);
    expect(screen.queryByText('Security Notifications')).toBeNull();
  });
});
