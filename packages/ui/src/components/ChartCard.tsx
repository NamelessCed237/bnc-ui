import { Card, Empty, Skeleton } from 'antd';
import type { ReactNode } from 'react';
import { useThemeMode } from '../theme/ThemeProvider';

export interface ChartCardProps {
  title: ReactNode;
  extra?: ReactNode;
  loading?: boolean;
  /** Aucun point à afficher : état vide à la place du graphique. */
  empty?: boolean;
  /** Hauteur de la zone du graphique, en px. Défaut : 300. */
  height?: number;
  children: ReactNode;
}

/** Cadre de graphique : titre, chargement, état vide. Le graphique lui-même vient de la librairie de votre choix. */
export function ChartCard({
  title,
  extra,
  loading,
  empty,
  height = 300,
  children,
}: ChartCardProps) {
  return (
    <Card title={title} extra={extra} style={{ height: '100%' }}>
      {/* Les graphiques (canvas) ne s'inversent pas en RTL : en héritant de dir=rtl, leurs textes se chevauchent. */}
      <div dir="ltr" style={{ height, position: 'relative' }}>
        {loading ? (
          <Skeleton active paragraph={{ rows: 6 }} />
        ) : empty ? (
          <Empty style={{ paddingTop: height / 4 }} />
        ) : (
          children
        )}
      </div>
    </Card>
  );
}

/** Thème @ant-design/charts accordé au mode clair ou sombre : `<Line theme={useChartTheme()} … />`. */
export function useChartTheme(): 'classic' | 'classicDark' {
  return useThemeMode().resolvedMode === 'dark' ? 'classicDark' : 'classic';
}
