/**
 * 404 inside the authenticated shell.
 *
 * Kept inside `AppShell` so a mistyped URL still shows the navigation and the signed-in user rather
 * than dumping them onto a blank page.
 */

import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom';
import { Card, PageHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/States';

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t('Page not found')} subtitle={t('That address does not exist in this application.')} />
      <Card>
        <EmptyState
          title={t('Nothing here')}
          message={t('Check the address, or use the navigation to find what you were looking for.')}
          action={
            <>
              <Link to="/" className="btn btn--primary">
                {t('Go to the dashboard')}
              </Link>
              <Link to="/tickets" className="btn btn--secondary">
                {t('Browse tickets')}
              </Link>
            </>
          }
        />
      </Card>
    </>
  );
}
