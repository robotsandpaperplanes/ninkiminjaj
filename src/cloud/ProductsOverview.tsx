import AdminPageLayout from '../shared/AdminPageLayout';
import { OpenInNewOutlined } from '@mui/icons-material';
import { Box, Button, List, ListItem, Paper, Typography } from '@mui/material';
import { productNavigation } from '../app/product-navigation';
import type { CloudSection } from '../app/routes';
import { NavigationIcon } from '../app/sidebar-ui';
import { products, productsTitle, unavailableProductLabel, unconfiguredExternalLabel, type ProductAdministration } from './product-administration';

function ProductAction({ label, administration, onNavigate }: {
  label: string; administration: ProductAdministration; onNavigate: (section: CloudSection) => void;
}) {
  if (administration.kind === 'integrated') {
    return <Button size="small" aria-label={`${label} — открыть администрирование`}
      onClick={() => onNavigate(administration.section)}>Открыть администрирование</Button>;
  }
  if (administration.kind === 'external' && administration.href) {
    return <Button size="small" href={administration.href} endIcon={<OpenInNewOutlined />}
      aria-label={`${label} — открыть внешнюю админ-панель`}>Открыть внешнюю админ-панель</Button>;
  }
  return <Typography variant="body2" color="text.secondary">
    {administration.kind === 'external' ? unconfiguredExternalLabel : unavailableProductLabel}
  </Typography>;
}

export default function ProductsOverview({ onNavigate }: { onNavigate: (section: CloudSection) => void }) {
  return <AdminPageLayout title={productsTitle} caption="Управление продуктами организации">
    <Paper variant="outlined">
      <List aria-label={productsTitle} disablePadding>
        {products.map(({ id, description, administration }, index) => {
          const { icon, label } = productNavigation[id];
          return <ListItem key={id} divider={index < products.length - 1} sx={{
            display: 'grid', gridTemplateColumns: { xs: '24px minmax(0, 1fr)', sm: '24px minmax(0, 1fr) minmax(0, auto)' },
            columnGap: 1.5, rowGap: .5, alignItems: 'start', px: { xs: 2, sm: 2.5 }, py: 1.25,
          }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', pt: .25 }}>
              <NavigationIcon src={icon} size={20} />
            </Box>
            <Box>
              <Typography component="h2" variant="body1" fontWeight={500}>{label}</Typography>
              <Typography variant="body2" color="text.secondary">{description}</Typography>
            </Box>
            <Box sx={{ gridColumn: { xs: 2, sm: 3 }, alignSelf: 'center', textAlign: { sm: 'right' } }}>
              <ProductAction label={label} administration={administration} onNavigate={onNavigate} />
            </Box>
          </ListItem>;
        })}
      </List>
    </Paper>
  </AdminPageLayout>;
}
