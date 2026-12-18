// Code commun aux apps web (playground) et mobile de la démo.
export { createDemoAuthProvider, DEMO_ACCOUNTS, DEMO_PASSWORD } from './auth';
export { sharedConfig } from './config';
export * from './resources';
export type { Category } from './resources/catalog';
export type { Product } from './resources/products';
export type { Order, Invoice } from './resources/sales';
export type { User } from './resources/admin';
export { seed } from './seed';
