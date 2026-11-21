import { Theme } from '@astryxdesign/core/theme';
import { render } from '@testing-library/react';
import { theme } from '../theme.js';

/** @param {{children: import('react').ReactNode}} props */
const ThemeWrapper = ({ children }) => <Theme theme={theme}>{children}</Theme>;

/**
 * Render with the design system's theme, as the real app does. The theme is passed as a wrapper so
 * `rerender` keeps it and updates the same tree instead of mounting a new one.
 */
export const renderWithTheme = (ui) => render(ui, { wrapper: ThemeWrapper });
