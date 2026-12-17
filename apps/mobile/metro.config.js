// Metro solo mira la carpeta de la app. `src/servicios/red.ts` lee
// `contracts/despliegues/testnet.json`, que vive fuera: se agrega a las carpetas vigiladas.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '../../contracts/despliegues')];

module.exports = config;
