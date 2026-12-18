/**
 * Notifications inbox.
 *
 * `unread=true` is the server-side filter (`inbox(unread_only=...)`), not a client filter over a
 * fetched page — filtering client-side would show "no unread" whenever the unread ones happened to
 * fall on another page.
 *
 * Marking one as read invalidates the whole notification key space, which includes the topbar badge
 * query, so the count moves immediately rather than at the next 30-second poll.
 */

import i18n, { t as translate } from 'i18next'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '../lib/i18n'
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, PageHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { Pagination } from '../components/ui/Table';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '../features/notifications/hooks';
import { useUnreadNotificationCount } from '../features/auth/hooks';
import { formatDateTime, formatRelative, humanise, roleLabel, statusLabel } from '../lib/format';
import type { Notification } from '../types/api';

export function NotificationsPage() {
  const { t } = useTranslation()
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);

  const notifications = useNotifications(unreadOnly, page);
  const unreadCount = useUnreadNotificationCount(true);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const rows = notifications.data?.results ?? [];
  const unread = unreadCount.data?.unread ?? 0;

  return (
    <>
      <PageHeader
        title={t('Notifications')}
        subtitle={unread > 0 ? t('{{value}} unread notification(s).', { value: formatNumber(unread) }) : t('You are all caught up.')}
        actions={
          <>
            <Button variant="secondary" onClick={() => void notifications.refetch()} loading={notifications.isFetching}>
              {t('Refresh')}
            </Button>
            <Button
              variant="primary"
              onClick={() => markAllRead.mutate()}
              loading={markAllRead.isPending}
              disabled={unread === 0}
            >
              {t('Mark all as read')}
            </Button>
          </>
        }
      />

      <Card flush>
        <div className="toolbar">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(event) => {
                setUnreadOnly(event.target.checked);
                setPage(1);
              }}
            />
            <span>{t('Unread only')}</span>
          </label>
          {unread > 0 ? (
            <span className="field__hint">
              {formatNumber(unread)} {t('unread. The badge in the top bar updates as you read them.')}
            </span>
          ) : null}
        </div>

        {notifications.isLoading ? (
          <LoadingState label={t('Loading notifications…')} />
        ) : notifications.isError ? (
          <ErrorState
            title={t('Could not load notifications')}
            error={notifications.error}
            onRetry={() => void notifications.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title={unreadOnly ? t('No unread notifications') : t('No notifications yet')}
            message={
              unreadOnly
                ? t('Everything has been read. Untick the filter to see your history.')
                : t('You will be told here when a ticket you care about is assigned, commented on or moved.')
            }
            action={
              unreadOnly ? (
                <Button variant="secondary" onClick={() => setUnreadOnly(false)}>
                  {t('Show all notifications')}
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            <ul className="notification-list">
              {rows.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  onMarkRead={() => markRead.mutate(notification.id)}
                  marking={markRead.isPending}
                />
              ))}
            </ul>
            <Pagination
              page={notifications.data?.page ?? 1}
              totalPages={notifications.data?.total_pages ?? 1}
              count={notifications.data?.count ?? 0}
              pageSize={notifications.data?.page_size ?? 25}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </>
  );
}

function NotificationRow({
  notification,
  onMarkRead,
  marking,
}: {
  notification: Notification;
  onMarkRead: () => void;
  marking: boolean;
}) {
  const { t } = useTranslation()
  const { title, body } = notificationText(notification)
  return (
    <li className={`notification${notification.is_read ? '' : ' notification--unread'}`}>
      <span
        className={`notification__dot${notification.is_read ? ' notification__dot--read' : ''}`}
        aria-hidden="true"
      />
      <div className="notification__main">
        <p className="notification__title">{title}</p>
        {body ? <p className="notification__body">{body}</p> : null}
        <div className="notification__meta">
          <span className="badge badge--outline">{t(notification.event_type, { defaultValue: humanise(notification.event_type.split('.')[1] ?? notification.event_type) })}</span>
          {notification.actor_name ? <span>{notification.actor_name}</span> : <span>{t('System')}</span>}
          {notification.ticket_key ? (
            <Link to={`/tickets?search=${encodeURIComponent(notification.ticket_key)}`}>
              {notification.ticket_key}
            </Link>
          ) : null}
          {notification.project_key ? <span>{notification.project_key}</span> : null}
          <span title={formatDateTime(notification.created_at)}>{formatRelative(notification.created_at)}</span>
        </div>
      </div>
      {!notification.is_read ? (
        <Button size="sm" variant="ghost" onClick={onMarkRead} loading={marking}>
          {t('Mark read')}
        </Button>
      ) : null}
    </li>
  );
}

// Translate only server-generated event text. Ticket titles and comments are user content.
function notificationText(item: Notification) {
  const { event_type: event, title, body, ticket_key: key, payload } = item
  if (i18n.language !== 'fa') return { title, body }
  if (key) {
    switch (event) {
      case 'ticket.created':
        return { title: translate('New ticket: {{key}}', { key }), body }
      case 'ticket.assigned':
      case 'ticket.reassigned':
        return { title: translate('{{key}} assigned to you', { key }), body }
      case 'comment.added':
        return { title: translate('New comment on {{key}}', { key }), body }
      case 'ticket.status_changed':
      case 'ticket.resolved':
      case 'ticket.reopened':
        if (typeof payload?.to_status === 'string') {
          return { title: translate('{{key}} is now {{status}}', { key, status: statusLabel(payload.to_status) }), body }
        }
    }
  }
  if (event === 'membership.added') {
    const project = title.match(/^You were added to (.+)$/)?.[1]
    const role = body?.match(/^Your role in this project is ([A-Z_]+)\.$/)?.[1]
    return {
      title: project ? translate('You were added to {{project}}', { project }) : title,
      body: role ? translate('Your role in this project is {{role}}.', { role: roleLabel(role) }) : body,
    }
  }
  return { title, body }
}
