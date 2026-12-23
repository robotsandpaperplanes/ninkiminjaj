import { ArrowBackOutlined, FlagOutlined, SearchOutlined, SpaceDashboardOutlined } from '@mui/icons-material';
import { Box, Stack, Typography } from '@mui/material';
import type { Meta } from '@storybook/react-vite';
import { NavigationIcon } from '../../app/sidebar-ui';
import { navigationIcons } from '../../app/navigation-icons';

export default { title: 'Foundations/Icons', tags: ['autodocs'] } satisfies Meta;

const icons = [
  [ArrowBackOutlined, 'Назад'], [SearchOutlined, 'Поиск'],
  [FlagOutlined, 'Уведомления'], [SpaceDashboardOutlined, 'Обзор системы'],
] as const;

export const NavigationIcons = {
  name: 'Значки навигации',
  render: () => <Stack component="ul" useFlexGap flexWrap="wrap" direction="row" gap={3} sx={{ listStyle: 'none', p: 0 }}>
    {icons.map(([Icon, label]) => <Stack component="li" alignItems="center" gap={1} key={label}>
      <Icon aria-hidden /><Typography variant="body2">{label}</Typography>
    </Stack>)}
    <Stack component="li" alignItems="center" gap={1}>
      <NavigationIcon src={navigationIcons.network} size={24} /><Typography variant="body2">Сеть</Typography>
    </Stack>
    <Stack component="li" alignItems="center" gap={1}>
      <Box component="img" width={24} height={24} src="/brand/mts-mark.svg" alt="" />
      <Typography variant="body2">МТС Линк</Typography>
    </Stack>
  </Stack>,
};
