import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  BankOutlined,
  BarChartOutlined,
  BellOutlined,
  BookOutlined,
  CalendarOutlined,
  CarOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  CloseOutlined,
  CloudOutlined,
  CreditCardOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  DeleteOutlined,
  DollarOutlined,
  DownloadOutlined,
  EditOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  FileDoneOutlined,
  FileOutlined,
  FileTextOutlined,
  FlagOutlined,
  FolderOutlined,
  GiftOutlined,
  GlobalOutlined,
  HeartOutlined,
  HomeOutlined,
  InboxOutlined,
  LineChartOutlined,
  LockOutlined,
  MailOutlined,
  MessageOutlined,
  PhoneOutlined,
  PictureOutlined,
  PieChartOutlined,
  PlusOutlined,
  ReadOutlined,
  RocketOutlined,
  SafetyOutlined,
  SettingOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  StarOutlined,
  TagOutlined,
  TagsOutlined,
  TeamOutlined,
  ToolOutlined,
  UnorderedListOutlined,
  UploadOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { ResourceIcon } from '@bncui/core';
import { isValidElement, useCallback, type ComponentType, type ReactNode } from 'react';
import { useOptionalBncConfig } from './app/BncProvider';

/**
 * Noms d'icônes neutres (Material Community Icons, utilisés tels quels sur mobile) et leur
 * équivalent Ant Design sur le web. Un projet en ajoute avec `config.icons`.
 */
export const WEB_ICONS: Record<string, ComponentType> = {
  account: UserOutlined,
  'account-group': TeamOutlined,
  'account-multiple': TeamOutlined,
  apps: AppstoreOutlined,
  archive: InboxOutlined,
  'arrow-left': ArrowLeftOutlined,
  bank: BankOutlined,
  bell: BellOutlined,
  book: BookOutlined,
  calendar: CalendarOutlined,
  car: CarOutlined,
  cart: ShoppingCartOutlined,
  cash: DollarOutlined,
  'chart-bar': BarChartOutlined,
  'chart-line': LineChartOutlined,
  'chart-pie': PieChartOutlined,
  check: CheckOutlined,
  'check-circle': CheckCircleOutlined,
  close: CloseOutlined,
  cloud: CloudOutlined,
  cog: SettingOutlined,
  'credit-card': CreditCardOutlined,
  'currency-usd': DollarOutlined,
  database: DatabaseOutlined,
  delete: DeleteOutlined,
  download: DownloadOutlined,
  email: MailOutlined,
  eye: EyeOutlined,
  file: FileOutlined,
  'file-check': FileDoneOutlined,
  'file-document': FileTextOutlined,
  flag: FlagOutlined,
  folder: FolderOutlined,
  'format-list-bulleted': UnorderedListOutlined,
  gift: GiftOutlined,
  heart: HeartOutlined,
  home: HomeOutlined,
  image: PictureOutlined,
  lock: LockOutlined,
  'map-marker': EnvironmentOutlined,
  message: MessageOutlined,
  'package-variant': InboxOutlined,
  pencil: EditOutlined,
  phone: PhoneOutlined,
  plus: PlusOutlined,
  receipt: FileDoneOutlined,
  rocket: RocketOutlined,
  school: ReadOutlined,
  'shield-account': SafetyOutlined,
  shopping: ShoppingOutlined,
  star: StarOutlined,
  store: ShopOutlined,
  tag: TagOutlined,
  'tag-multiple': TagsOutlined,
  tools: ToolOutlined,
  truck: CarOutlined,
  upload: UploadOutlined,
  'view-dashboard': DashboardOutlined,
  web: GlobalOutlined,
};

export interface BncIconProps {
  /** Nom neutre ('shopping'), ou élément React. */
  icon: ResourceIcon;
  /** Affiché pour un nom inconnu. Défaut : AppstoreOutlined. */
  fallback?: ReactNode;
}

/** Affiche une icône de resource, de route ou d'action. */
export function BncIcon({ icon, fallback }: BncIconProps) {
  const custom = useOptionalBncConfig()?.icons;
  return <>{resolveIcon(icon, custom, fallback)}</>;
}

/** Version fonction, pour les listes d'éléments (menu, actions). */
export function resolveIcon(
  icon: ResourceIcon,
  custom?: Record<string, ReactNode>,
  fallback: ReactNode = <AppstoreOutlined />,
): ReactNode {
  if (typeof icon !== 'string') return isValidElement(icon) || icon == null ? icon : fallback;
  if (custom?.[icon] !== undefined) return custom[icon];
  const Icon = WEB_ICONS[icon];
  return Icon ? <Icon /> : fallback;
}

/** Hook : résout les noms avec les icônes ajoutées par le projet. */
export function useIconResolver() {
  const custom = useOptionalBncConfig()?.icons;
  return useCallback(
    (icon: ResourceIcon | undefined) =>
      icon === undefined ? undefined : resolveIcon(icon, custom),
    [custom],
  );
}
