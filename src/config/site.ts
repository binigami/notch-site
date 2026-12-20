/** Product strings, surface terminology and primary navigation live here. */
export const site = {
  name: 'START-UP',
  skinTerm: 'Skins',
  version: 'Preview 01',
  nav: [
    { label: 'Home', href: '/' }, { label: 'Download', href: '/download/' },
    { label: 'Skins', href: '/skins/' }, { label: 'Widgets', href: '/widgets/' },
    { label: 'About', href: '/about/' },
  ],
} as const;
export default site;
