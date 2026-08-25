import type {App} from 'vue';
import {library} from '@fortawesome/fontawesome-svg-core';
import {FontAwesomeIcon} from '@fortawesome/vue-fontawesome';
import {fas} from '@fortawesome/free-solid-svg-icons';

export const setupFontAwesome = (app: App): void => {
  // Регистрирует абсолютно все Solid-иконки
  library.add(fas);

  app.component('font-awesome-icon', FontAwesomeIcon);
};