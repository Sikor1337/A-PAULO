/** DOM ids linking a form tab to its panel. The caller renders `role="tabpanel"` with `formTabPanelId`. */
export const formTabId = (key: string) => `form-tab-${key}`;
export const formTabPanelId = (key: string) => `form-tabpanel-${key}`;
