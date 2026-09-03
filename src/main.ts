import {createApp} from 'vue';
import {createPinia} from 'pinia';
import {abilitiesPlugin} from '@casl/vue';
import App from './App.vue';
import {router} from './router';
import {useAuthStore} from './stores/auth.store';
import {setupFontAwesome} from './plugins/fontawesome';
import {ability} from './plugins/casl';
import './assets/styles/main.css';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(abilitiesPlugin, ability, {
  useDirective: true,
});

const authStore = useAuthStore();
authStore.initAuth().finally(() => {
  app.use(router);
  setupFontAwesome(app);
  app.mount('#app');
});