import type { ComponentType } from 'react';
import { DialogExample, DrawerExample, HeaderExample, LayoutExample, SearchExample, SidebarExample, TableExample, TabsExample } from './examples';

import { WorkflowExample } from './workflow-example';

type Family = 'Навигация' | 'Страницы' | 'Данные' | 'Диалоги' | 'Поиск';
const platformVariants = { cloud: 'Облачное', server: 'Серверное', lab: 'Серверное (LAB)' };
const allModes = 'Облачное, Серверное, Серверное (LAB)';

export type CatalogEntry = {
  family: Family;
  name: string;
  purpose: string;
  variants: Record<string, string>;
  Example: ComponentType<{ variant: string }>;
  props: readonly string[];
  snippet: string;
  responsive: string;
  modes?: string;
  limitation: string;
  extracted?: boolean;
};

export const catalog: CatalogEntry[] = [
  {
    family: 'Страницы', name: 'AdminPageLayout', Example: LayoutExample, extracted: true,
    purpose: 'Собирает заголовок, путь к разделу, действия и содержимое страницы.',
    variants: { parent: 'Облачное · список', child: 'Облачное · карточка', server: 'Серверное · настройки', lab: 'Серверное (LAB) · настройки', narrow: 'Длинный заголовок' },
    props: ['title, caption', 'breadcrumb, actions', 'tabs, titleRef, children'],
    snippet: '<AdminPageLayout title="Сотрудники" actions={actions}>{content}</AdminPageLayout>',
    responsive: 'При ширине области до 640 px действия переходят под заголовок.',
    limitation: 'Стандартная серверная версия использует собственные отступы. Пример показывает серверное содержимое в общей компоновке.',
  },
  {
    family: 'Страницы', name: 'AdminTabs', Example: TabsExample, purpose: 'Переключает панели внутри раздела.',
    variants: { standard: 'Обычные вкладки', disabled: 'Недоступная вкладка', long: 'Длинный список' },
    props: ['label, items, value', 'onChange, keepMounted'],
    snippet: '<AdminTabs label="Настройки" items={items} value={value} onChange={setValue} />',
    responsive: 'Прокрутка появляется, если вкладки занимают больше доступной ширины.',
    limitation: 'URL и сохранение выбранной вкладки определяет приложение.',
  },
  {
    family: 'Навигация', name: 'AdminAppHeader', Example: HeaderExample, purpose: 'Размещает логотип, выбор режима, поиск и действия.',
    variants: platformVariants,
    props: ['appearance, position', 'menuControl, modeControl', 'search, actions'],
    snippet: '<AdminAppHeader appearance="dark" modeControl={modeControl} search={search} actions={actions} />',
    responsive: 'Текстовый логотип скрывается на узком экране. Действия могут перейти на следующую строку.',
    limitation: 'Доступность действий, маршруты и заполнение панели определяет приложение.',
  },
  {
    family: 'Навигация', name: 'AdminSidebar', Example: SidebarExample, purpose: 'Показывает группы разделов, вложенные ссылки и текущую страницу.',
    variants: { ...platformVariants, long: 'Длинное меню LAB' },
    props: ['label, heading, width', 'groups, activeId', 'expandedIds, onToggle'],
    snippet: '<AdminSidebar label="Разделы" groups={groups} activeId={activeId} expandedIds={expanded} onToggle={toggle} />',
    responsive: 'Начиная с 1440 px облачный вариант занимает 320 px, LAB — 280 px, стандартный — 240 px.',
    limitation: 'Контейнер навигации и мобильную панель определяет приложение.',
  },
  {
    family: 'Данные', name: 'AdminDataTable', Example: TableExample,
    purpose: 'Показывает записи, фильтры, сортировку, постраничную навигацию и действия со строками.',
    variants: { cloud: 'Сотрудники', server: 'Узлы', lab: 'Шаблоны LAB', loading: 'Загрузка', empty: 'Пусто',
      'no-results': 'Нет совпадений', error: 'Ошибка', 'read-only': 'Только просмотр' },
    props: ['label, rows, rowId, columns', 'filter, filters, sort, onSortChange', 'pagination, selection, rowActions', 'loading, error, onRetry, emptyMessage, noResultsMessage, minWidth'],
    snippet: '<AdminDataTable label="Сотрудники" rows={rows} rowId={rowId} columns={columns} pagination={pagination} />',
    responsive: 'На узком экране прокручивается область таблицы.',
    limitation: 'Пример имитирует выдачу страниц локально. Параметры запроса и правила доступа задаёт приложение.',
  },
  {
    family: 'Поиск', name: 'GlobalSearch', Example: SearchExample, purpose: 'Открывает поиск с группами результатов и управлением с клавиатуры.',
    modes: 'Облачное и Серверное (LAB). В стандартной серверной панели используются фильтры разделов.',
    variants: { cloud: 'Облачное', lab: 'Серверное (LAB)', empty: 'Нет совпадений', loading: 'Загрузка', error: 'Ошибка' },
    props: ['open, onOpenChange', 'query, onQueryChange', 'groups, onSelect', 'loading, error, shortcut'],
    snippet: '<GlobalSearch open={open} onOpenChange={setOpen} query={query} onQueryChange={setQuery} groups={groups} onSelect={select} />',
    responsive: 'Список прокручивается внутри диалога, поле поиска остаётся доступным.',
    limitation: 'Индекс, ранжирование, доступность результатов и маршруты определяет приложение.',
  },
  {
    family: 'Диалоги', name: 'EntityDetailsDrawer', Example: DrawerExample, purpose: 'Открывает сведения о записи и действия в правой панели.',
    variants: { edit: 'Редактирование', 'read-only': 'Только просмотр', loading: 'Загрузка', pending: 'Сохранение', error: 'Ошибка' },
    props: ['open, title, summary, sections', 'actions, onSave, onClose', 'loading, pending, error, readOnly, saveDisabled'],
    snippet: '<EntityDetailsDrawer open={open} title="Сведения" sections={sections} onClose={close} />',
    responsive: 'Ширина панели ограничена шириной окна. Длинное содержимое прокручивается внутри панели.',
    limitation: 'Закреплённая панель обзора LAB и проверка несохранённых изменений относятся к приложению.',
  },
  {
    family: 'Диалоги', name: 'AdminWorkflowDialog', Example: WorkflowExample,
    purpose: 'Ведёт через настройку, проверку, подтверждение, выполнение и результат операции.',
    variants: { cloud: 'Облачное · правило синхронизации', license: 'Серверное · замена лицензии',
      certificate: 'Серверное (LAB) · замена сертификата', invalid: 'Ошибка проверки файла' },
    props: ['open, title, caption', 'steps, activeStep, children', 'status, error', 'primaryAction, secondaryAction, backAction, dismissAction'],
    snippet: '<AdminWorkflowDialog open={open} title="Замена лицензии" steps={steps} activeStep={stepId} status={status} primaryAction={next}>{content}</AdminWorkflowDialog>',
    responsive: 'На телефоне мастер занимает весь экран. Содержимое прокручивается между заголовком и кнопками.',
    limitation: 'Состав этапов, проверку данных, закрытие во время операции и повтор определяет приложение.',
  },
  {
    family: 'Диалоги', name: 'ConfirmationDialog', Example: DialogExample, purpose: 'Запрашивает подтверждение перед выполнением действия.',
    variants: { standard: 'Обычное', destructive: 'Удаление', unsaved: 'Несохранённые изменения', pending: 'Выполнение', error: 'Ошибка' },
    props: ['open, title, children', 'confirmLabel, cancelLabel, destructive', 'pending, error, onConfirm, onCancel'],
    snippet: '<ConfirmationDialog open={open} title="Удалить запись?" onConfirm={remove} onCancel={close} destructive>{message}</ConfirmationDialog>',
    responsive: 'Кнопки переносятся при нехватке ширины. Диалог удерживает фокус до закрытия.',
    limitation: 'Операцию, обработку ошибки и состояние ожидания контролирует приложение.',
  },
];

export const families: readonly Family[] = ['Навигация', 'Страницы', 'Данные', 'Диалоги', 'Поиск'];
export { allModes };
