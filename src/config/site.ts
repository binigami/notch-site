/** Product strings, surface terminology and primary navigation live here. */
export const site = {
  name: 'START-UP',
  skinTerm: 'Skins',
  version: 'Suite v1',
  nav: [
    { label: 'Home', href: '/' },
    { label: 'Download', href: '/download/' },
    { label: 'Skins', href: '/skins/' },
    { label: 'Companion', href: '/companion/' },
    { label: 'Tools', href: '/tools/' },
    { label: 'Widgets', href: '/widgets/' },
    { label: 'About', href: '/about/' },
  ],
} as const;
export default site;
