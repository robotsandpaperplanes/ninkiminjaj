import { useId, useState } from 'react';
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Chip, Divider, FormControlLabel, Link, Radio, RadioGroup,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import { ExpandMoreOutlined } from '@mui/icons-material';
import { TextField } from '../app/ModeVisibility';
import { routePath, type AdminRoute } from '../app/routes';
import { FormDialog, SettingsSection } from '../shared/admin-ui';
import { roleConfig } from '../role-model';
import { systemGroups } from '../multi-model';
import { permissionSources, type EffectivePermission, type EffectiveState, type EmployeeAccess, type OverrideKey, type OverrideValue } from './employee-access';

export const accessLabels: Record<EffectiveState, string> = {
  allow: 'Разрешено', deny: 'Запрещено', unset: 'Не задано', conflict: 'Есть конфликт', unknown: 'Не определено',
};
export const sourceLabels = {
  role: 'Роль', group: 'Группа', baseline: 'Общие права', organization: 'Организация', personal: 'Исключение',
  system: 'Системный доступ', product: 'Доступ к продукту',
} as const;
const overrideLabels: Record<OverrideValue, string> = {
  inherit: 'Наследовать', allow: 'Разрешить', deny: 'Запретить',
};

export type CloudNavigate = (route: Extract<AdminRoute, { mode: 'cloud' }>) => void;
type Assignment = EmployeeAccess['roles'][number];

export function AccessStateChip({ value }: { value: EffectiveState }) {
  const color = value === 'allow' ? 'success' : value === 'deny' ? 'error' : value === 'conflict' ? 'warning' : 'default';
  return <Chip size="small" variant="outlined" color={color} label={accessLabels[value]}
    sx={{ minHeight: 24, height: 'auto', maxWidth: '100%', '& .MuiChip-label': { whiteSpace: 'normal' } }} />;
}

export function AssignmentLink({ assignment, navigate }: { assignment: Assignment; navigate: CloudNavigate }) {
  const route = { mode: 'cloud', section: assignment.type === 'role' ? 'roles' : 'multi-groups', id: assignment.group.id } as const;
  return <Link href={routePath(route)} onClick={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(route);
  }} sx={{ overflowWrap: 'anywhere' }}>{assignment.group.name}</Link>;
}

function PermissionSourceList({ permission }: { permission: EffectivePermission }) {
  const configured = permission.sources.filter(source => source.value !== 'unset');
  const defined = [...permission.applied, ...configured.filter(source => !permission.applied.includes(source))];
  if (!defined.length) return <Typography variant="body2" color="text.secondary">Нет заданных значений</Typography>;
  const sources = (entries: typeof defined) => <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
    {entries.map(source => <Typography component="li" variant="body2" key={source.type + (source.id ?? source.name)}
      color={permission.applied.includes(source) ? 'text.primary' : 'text.secondary'}>
      {sourceLabels[source.type]} · {source.name} · {accessLabels[source.value]}{source.detail && ' · ' + source.detail}
    </Typography>)}
  </Box>;
  return <>
    {sources(defined.slice(0, 2))}
    {defined.length > 2 && <Box component="details" sx={{ mt: 0.5 }}>
      <Typography component="summary" variant="caption" color="primary.main" sx={{ cursor: 'pointer' }}>Ещё источники · {defined.length - 2}</Typography>
      {sources(defined.slice(2))}
    </Box>}
  </>;
}

function PermissionResult({ permission, canEdit, edit }: { permission: EffectivePermission; canEdit: boolean; edit: () => void }) {
  return <>
    <AccessStateChip value={permission.effective} />
    {permission.override !== 'inherit' && <Typography variant="caption" display="block" sx={{ mt: 0.5 }} color={permission.overrideApplied ? 'info.main' : 'warning.main'}>
      {permission.overrideApplied ? 'Переопределено индивидуально' : 'Исключение не применяется'} · {overrideLabels[permission.override]}
    </Typography>}
    {permission.overrideKey && <Typography variant="caption" display="block" color="text.secondary">Наследуется · {accessLabels[permission.inherited]}</Typography>}
    {canEdit && permission.overrideKey && (!permission.restriction || permission.override !== 'inherit') && <Button size="small" onClick={edit}
      aria-label={`Изменить исключение · ${permission.label}`} sx={{ minWidth: 0 }}>Изменить</Button>}
    {permission.restriction && <Typography variant="caption" display="block" color="text.secondary">{permission.restriction}</Typography>}
  </>;
}

function AssignmentCard({ assignment, access, navigate }: { assignment: Assignment; access: EmployeeAccess; navigate: CloudNavigate }) {
  const { group, type, member } = assignment;
  const configured = permissionSources(access, assignment);
  const products = access.products.flatMap(product => product.sources.filter(source => source.type === type && source.id === group.id && source.value !== 'unset')
    .map(source => ({ name: product.id, state: source.value })));
  const title = type === 'role' ? roleConfig(group).administrative ? 'Административная роль' : 'Пользовательская роль'
    : group.systemGroup ? systemGroups[group.systemGroup].caption : 'Функциональная группа';
  const description = group.description || (group.systemGroup ? systemGroups[group.systemGroup].description : undefined);
  return <Stack gap={1}>
    <Stack direction="row" useFlexGap flexWrap="wrap" alignItems="center" gap={1}>
      <AssignmentLink assignment={assignment} navigate={navigate} />
      <Chip size="small" variant="outlined" label={title} />
      {member && <Chip size="small" label={member.source === 'sso' ? 'Назначено через SSO' : 'Назначено вручную'} />}
    </Stack>
    {description && <Typography variant="body2" color="text.secondary">{description}</Typography>}
    {!!(configured.length || products.length) && <Accordion disableGutters variant="outlined" elevation={0}>
      <AccordionSummary expandIcon={<ExpandMoreOutlined />}>
        <Typography variant="body2">Заданные права и доступ к продуктам · {configured.length + products.length}</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack gap={0.75}>
          {configured.map(({ permission, source }) => <Typography key={permission.id} variant="body2">
            {permission.label} · {accessLabels[source.value]}{source.detail && ' · ' + source.detail}
          </Typography>)}
          {products.map(product => <Typography key={product.name} variant="body2">{product.name} · {accessLabels[product.state]}</Typography>)}
        </Stack>
      </AccordionDetails>
    </Accordion>}
  </Stack>;
}

export default function EmployeeAccessPanel({ access, navigate, setOverride, canEdit }: {
  access: EmployeeAccess; navigate: CloudNavigate; setOverride: (key: OverrideKey, value: OverrideValue) => boolean; canEdit: boolean;
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<OverrideValue>('inherit');
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('sm'));
  const overrideLabelId = useId();
  const selected = access.rights.find(permission => permission.id === editing);
  const systemAssignment = access.system ? { group: access.system, type: 'system' as const } : undefined;
  const groups = [...access.memberships, ...(access.baseline ? [access.baseline] : []), ...(systemAssignment ? [systemAssignment] : [])];
  const matching = query.trim().toLocaleLowerCase('ru');
  const permissions = access.rights.filter(permission => [permission.label, permission.category].join(' ').toLocaleLowerCase('ru').includes(matching));
  const categories = [...new Set(permissions.map(permission => permission.category))];

  function edit(permission: EffectivePermission) {
    setEditing(permission.id);
    setDraft(permission.override);
  }

  function commit(value: OverrideValue) {
    if (selected?.overrideKey && setOverride(selected.overrideKey, value)) setEditing(null);
  }

  return <Stack gap={2}>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', xl: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
      <SettingsSection title="Назначенные роли">
        {access.roles.length ? <Stack divider={<Divider flexItem />} gap={1.5}>
          {access.roles.map(item => <AssignmentCard key={item.group.id} assignment={item} access={access} navigate={navigate} />)}
        </Stack> : <Typography variant="body2" color="text.secondary">Дополнительные роли не назначены</Typography>}
      </SettingsSection>
      <SettingsSection title="Группы и общие права">
        {groups.length ? <Stack divider={<Divider flexItem />} gap={1.5}>
          {groups.map(item => <AssignmentCard key={item.group.id} assignment={item} access={access} navigate={navigate} />)}
        </Stack> : <Typography variant="body2" color="text.secondary">Группы не назначены</Typography>}
      </SettingsSection>
    </Box>
    <SettingsSection title="Итоговые права">
      <Alert severity="info">
        Расчёт по сохранённой конфигурации прототипа. При расхождении источников показан конфликт. Проверки тарифа, серверной политики и доступа к отдельным объектам выполняются за пределами макета.
      </Alert>
      <Typography variant="body2" color="text.secondary">Для общих изменений настройте роль или группу. Индивидуальное переопределение предназначено для исключений.</Typography>
      <Accordion disableGutters variant="outlined" elevation={0}>
        <AccordionSummary expandIcon={<ExpandMoreOutlined />}><Typography fontWeight={500}>Доступ к продуктам</Typography></AccordionSummary>
        <AccordionDetails>
          <Stack divider={<Divider flexItem />} gap={1}>
            {access.products.map(product => <Stack key={product.id} gap={0.5} sx={{ py: 0.5 }}>
              <Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap gap={1}><Typography>{product.id}</Typography><AccessStateChip value={product.effective} /></Stack>
              {product.applied.map(source => <Typography key={source.type + source.id} variant="caption" color="text.secondary">{sourceLabels[source.type]} · {source.name} · {accessLabels[source.value]}</Typography>)}
            </Stack>)}
          </Stack>
        </AccordionDetails>
      </Accordion>
      <TextField size="small" label="Поиск по правам" value={query} onChange={event => setQuery(event.target.value)} sx={{ maxWidth: 390 }} />
      {!categories.length && <Typography variant="body2" color="text.secondary">Права не найдены</Typography>}
      <Stack gap={1}>
        {categories.map(category => {
          const items = permissions.filter(permission => permission.category === category);
          return <Accordion key={category} disableGutters variant="outlined" elevation={0}
            slotProps={{ transition: { mountOnEnter: true, unmountOnExit: true } }}>
          <AccordionSummary expandIcon={<ExpandMoreOutlined />}><Typography fontWeight={500}>{category}</Typography></AccordionSummary>
          <AccordionDetails sx={{ px: { xs: 1.5, sm: 2 } }}>
            {compact ? <Stack component="ul" aria-label={category} gap={1.5} divider={<Divider component="li" aria-hidden="true" />}
              sx={{ listStyle: 'none', m: 0, p: 0, overflowWrap: 'anywhere' }}>
              {items.map(permission => <Stack component="li" key={permission.id} gap={1}>
                <Box>
                  <Typography component="h4" variant="subtitle2">{permission.label}</Typography>
                  {permission.description && <Typography variant="caption" color="text.secondary">{permission.description}</Typography>}
                </Box>
                <Box><PermissionResult permission={permission} canEdit={canEdit} edit={() => edit(permission)} /></Box>
                <Box><Typography variant="caption" color="text.secondary">Источники</Typography><PermissionSourceList permission={permission} /></Box>
              </Stack>)}
            </Stack> : <TableContainer>
              <Table size="small" aria-label={category} sx={{
                tableLayout: 'fixed',
                '& td, & th': { verticalAlign: 'top', overflowWrap: 'anywhere', px: { xs: 0.75, sm: 1.5 } },
              }}>
                <TableHead><TableRow>
                  <TableCell sx={{ width: { xs: '38%', sm: '30%' } }}>Право</TableCell><TableCell sx={{ width: { xs: '30%', sm: '24%' } }}>Итог</TableCell><TableCell>Источники</TableCell>
                </TableRow></TableHead>
                <TableBody>{items.map(permission => (
                  <TableRow key={permission.id}>
                    <TableCell scope="row" component="th">
                      <Typography variant="body2" fontWeight={500}>{permission.label}</Typography>
                      {permission.description && <Typography variant="caption" color="text.secondary">{permission.description}</Typography>}
                    </TableCell>
                    <TableCell>
                      <PermissionResult permission={permission} canEdit={canEdit} edit={() => edit(permission)} />
                    </TableCell>
                    <TableCell><PermissionSourceList permission={permission} /></TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </TableContainer>}
          </AccordionDetails>
        </Accordion>;
        })}
      </Stack>
    </SettingsSection>
    <FormDialog title={selected?.label ?? 'Индивидуальное разрешение'} open={!!selected} onClose={() => setEditing(null)}
      actions={selected && <>
        {selected.override !== 'inherit' && <Button onClick={() => commit('inherit')}>Сбросить переопределение</Button>}
        <Button variant="contained" disabled={draft === selected.override || (draft !== 'inherit' && !!selected.restriction)} onClick={() => commit(draft)}>Сохранить</Button>
      </>}>
      {selected && <Stack gap={2}>
        <Alert severity="info">Экспериментальное исключение для одного сотрудника. Настройки роли и группы сохраняются.</Alert>
        <Typography>Наследуется · {accessLabels[selected.inherited]}</Typography>
        <PermissionSourceList permission={selected} />
        {selected.restriction && <Typography variant="body2" color="warning.main">{selected.restriction}</Typography>}
        <Typography id={overrideLabelId} variant="subtitle2">Индивидуальное разрешение</Typography>
        <RadioGroup aria-labelledby={overrideLabelId} value={draft} onChange={(_, value) => setDraft(value as OverrideValue)}>
          {Object.entries(overrideLabels).map(([value, label]) => <FormControlLabel key={value} value={value} label={label}
            control={<Radio />} disabled={value !== 'inherit' && !!selected.restriction} />)}
        </RadioGroup>
      </Stack>}
    </FormDialog>
  </Stack>;
}
