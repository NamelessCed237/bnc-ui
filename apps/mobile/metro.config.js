// Configuration Metro d'Expo : elle gère déjà le monorepo (packages du workspace, pnpm).
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
