import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useLayoutEffect } from 'react';
import { IconButton } from 'react-native-paper';
import { createElement } from 'react';

export { nativePath, parseParam, withQuery } from './routes';

/** Paramètres de route autres que `resource` et `id` : filtres ou valeurs de départ. */
export function useExtraParams(): Record<string, string> {
  const params = useLocalSearchParams<Record<string, string | string[]>>();
  return Object.fromEntries(
    Object.entries(params)
      .filter(([key]) => key !== 'resource' && key !== 'id')
      .map(([key, value]) => [key, Array.isArray(value) ? (value[0] ?? '') : value]),
  );
}

/**
 * Titre de l'écran, et un bouton retour à la place du menu (fiche, formulaire).
 * `fallback` : page ouverte si l'historique est vide (lien direct).
 */
export function useScreenHeader(
  title: string,
  options: { back?: string; right?: () => React.ReactNode } = {},
) {
  const navigation = useNavigation();
  const router = useRouter();
  const { back, right } = options;
  useLayoutEffect(() => {
    navigation.setOptions({
      title,
      headerRight: right,
      ...(back
        ? {
            headerLeft: () =>
              createElement(IconButton, {
                icon: 'arrow-left',
                accessibilityLabel: 'back',
                onPress: () => (router.canGoBack() ? router.back() : router.replace(back as never)),
              }),
          }
        : { headerLeft: undefined }),
    });
  }, [navigation, router, title, back, right]);
}
