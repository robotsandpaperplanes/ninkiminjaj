import AdminPageLayout from '../shared/AdminPageLayout';
import { AddOutlined } from '@mui/icons-material';
import { Button } from '@mui/material';
import { collaborationCloudLabels } from '../app/routes';
import { EmptyState } from '../shared/admin-ui';

export default function TeamsPage({ notify }: { notify: (message: string) => void }) {
  return <AdminPageLayout title={collaborationCloudLabels.teams}>
    <EmptyState title="Команд пока нет" action={
      <Button variant="contained" startIcon={<AddOutlined />} onClick={() => notify('Добавление команд пока недоступно.')}>
        Добавить команду
      </Button>
    } />
  </AdminPageLayout>;
}
