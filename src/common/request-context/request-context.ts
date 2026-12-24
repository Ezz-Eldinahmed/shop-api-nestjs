import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestStore {
  userId?: string;
  role?: string;
}

export const REQUEST_CONTEXT = Symbol('REQUEST_CONTEXT');

export const requestContextStorage = new AsyncLocalStorage<RequestStore>();
