export const slots = {
  notch_closed: ['Closed Notch', 'Idle pill, mascot and rim'],
  notch_expanded: ['Expanded Notch', 'Quick tabs, cards and File Shelf'],
  dock: ['Floating Dock', 'Orb, emblem and radial petals'],
  taskbar: ['Taskbar', 'All three layouts and their active indicators'],
  start_menu: ['Start Menu & Overlays', 'Start, Calendar, Quick Settings, Clipboard and Alt+Tab'],
  wallpaper: ['Live Wallpaper', 'Image or video, fit and dimming'],
  widgets: ['Desktop Widgets', 'Card edges, typography and accent'],
  settings: ['Settings Studio', 'Sidebar, cards and primary accent'],
} as const;

export type Slot = keyof typeof slots;
export const slotNames = Object.keys(slots) as Slot[];
