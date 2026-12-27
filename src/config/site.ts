/** Product strings, surface terminology and primary navigation live here. */
export const site = {
  name: 'JugaadOS',
  skinTerm: 'Skins',
  version: 'Beta channel',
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

/** Desktop engine deep links are explicit, never generated from arbitrary input. */
export const engineHub = {
  productName: 'JugaadOS',
  ffmpeg: {
    id: 'ffmpeg',
    deepLink: 'jugaados://engines/ffmpeg',
    download: 'https://www.gyan.dev/ffmpeg/builds/',
    winget: 'winget install -e --id Gyan.FFmpeg.Essentials',
  },
  libreoffice: {
    id: 'libreoffice',
    deepLink: 'jugaados://engines/libreoffice',
    download: 'https://www.libreoffice.org/download/',
    winget: 'winget install -e --id TheDocumentFoundation.LibreOffice',
  },
} as const;
