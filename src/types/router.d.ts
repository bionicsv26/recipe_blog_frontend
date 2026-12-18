import 'vue-router';
import {Role} from '@/types/auth.types';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    guestOnly?: boolean;
    roles?: Role[];
    layout?: 'default' | 'auth' | 'cabinet';
  }
}
