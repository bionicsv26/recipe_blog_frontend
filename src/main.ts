import {createApp} from 'vue';
import {createPinia} from 'pinia';
import App from './App.vue';
import {router} from './router';
import {useAuthStore} from './stores/auth.store';
import './assets/styles/main.css';

import {library} from '@fortawesome/fontawesome-svg-core';
import {FontAwesomeIcon} from '@fortawesome/vue-fontawesome';
import {
  faHeart,
  faStar,
  faClock,
  faUser,
  faUtensils,
  faMagnifyingGlass
} from '@fortawesome/free-solid-svg-icons';

library.add(faHeart, faStar, faClock, faUser, faUtensils, faMagnifyingGlass);

const app = createApp(App);
const pinia = createPinia();
app.component('font-awesome-icon', FontAwesomeIcon);

app.use(pinia);

const authStore = useAuthStore();
authStore.initAuth().finally(() => {
  app.use(router);
  app.mount('#app');
});