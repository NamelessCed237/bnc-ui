import { defineMessages } from '@bncui/core';

// Langue RTL de démonstration, volontairement partielle : les clés absentes retombent sur l'anglais.
export default defineMessages({
  common: {
    save: 'حفظ',
    cancel: 'إلغاء',
    create: 'إنشاء',
    edit: 'تعديل',
    delete: 'حذف',
    search: 'بحث',
  },
  theme: {
    label: 'المظهر',
    light: 'فاتح',
    dark: 'داكن',
    system: 'النظام',
  },
  language: {
    label: 'اللغة',
  },
  resources: {
    products: { label: 'المنتجات' },
    categories: { label: 'الفئات' },
    orders: { label: 'الطلبات' },
    invoices: { label: 'الفواتير' },
    users: { label: 'المستخدمون' },
  },
  menuGroups: {
    catalog: 'الكتالوج',
    sales: 'المبيعات',
    admin: 'الإدارة',
  },
  layout: {
    home: 'الرئيسية',
    profile: 'الملف الشخصي',
    settings: 'الإعدادات',
    logout: 'تسجيل الخروج',
  },
  auth: {
    title: 'تسجيل الدخول',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    submit: 'دخول',
  },
});
