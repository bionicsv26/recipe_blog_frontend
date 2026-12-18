import {FontAwesomeIcon} from '@fortawesome/vue-fontawesome';

declare module 'vue' {
  export interface GlobalComponents {
    FontAwesomeIcon: typeof FontAwesomeIcon;
    'font-awesome-icon': typeof FontAwesomeIcon;
  }
}

export {};
