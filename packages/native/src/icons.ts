import type { ResourceIcon } from '@bncui/core';

/**
 * Nom d'icône Material Community Icons (https://pictogrammers.com/library/mdi/) pour React Native
 * Paper. Les noms neutres des resources sont déjà ceux-là ; un élément React (web) est remplacé.
 */
export function iconName(icon: ResourceIcon | undefined, fallback = 'apps'): string {
  return typeof icon === 'string' && icon ? icon : fallback;
}
