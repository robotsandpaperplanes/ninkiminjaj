import type { Theme } from '@mui/material/styles';

const paletteGroups = [
  ['primary', 'Основные действия'], ['secondary', 'Дополнительные действия'],
  ['text', 'Текст'], ['background', 'Поверхности'], ['action', 'Состояния действий'],
  ['success', 'Успех'], ['warning', 'Предупреждения'], ['error', 'Ошибки'], ['info', 'Информация'],
  ['common', 'Базовые цвета'], ['grey', 'Нейтральные оттенки'],
] as const;

const descriptions: Record<string, string> = {
  'primary.main': 'Основные действия и ссылки',
  'text.primary': 'Основной текст', 'text.secondary': 'Второстепенный текст', 'text.disabled': 'Недоступный текст',
  'background.default': 'Фон страницы', 'background.paper': 'Карточки, меню и диалоги',
  'action.hover': 'Фон при наведении', 'action.selected': 'Выбранные элементы',
  'action.disabled': 'Недоступные действия', 'action.disabledBackground': 'Фон недоступных действий',
  'action.active': 'Активные действия', 'action.focus': 'Фон при фокусе',
  divider: 'Разделители и границы таблиц',
  'border.outlined': 'Границы карточек', 'surface.input': 'Фон полей ввода',
  'interaction.focus': 'Обводка клавиатурного фокуса', 'interaction.selection': 'Выделение текста',
};

export type ColorEntry = { name: string; value: string; category: string; usage: string; cssVariable: string };

function entry(name: string, value: string, category: string): ColorEntry {
  return { name, value, category, usage: descriptions[name] ?? category, cssVariable: '--admin-' + name.replaceAll('.', '-') };
}

// Only metadata lives here. All values come from the same resolved MUI theme
// used by the application, including colors MUI derives from the main colors.
export function colorEntries(theme: Theme): ColorEntry[] {
  const result: ColorEntry[] = [];
  for (const [group, category] of paletteGroups) {
    for (const [key, value] of Object.entries(theme.palette[group])) {
      if (typeof value === 'string') result.push(entry(`${group}.${key}`, value, category));
    }
  }
  result.push(entry('divider', theme.palette.divider, 'Границы'));
  for (const [group, colors] of Object.entries(theme.foundation.colors)) {
    for (const [key, value] of Object.entries(colors)) {
      result.push(entry(`${group}.${key}`, value, group === 'border' ? 'Границы' : group === 'surface' ? 'Поверхности' : 'Глобальные состояния'));
    }
  }
  return result;
}

export function colorVariables(theme: Theme): Record<string, string> {
  return Object.fromEntries(colorEntries(theme).map(token => [token.cssVariable, token.value]));
}
