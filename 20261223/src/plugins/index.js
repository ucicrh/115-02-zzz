import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { createRulesPlugin } from 'vuetify'
import router from '../router'
/**
 * plugins/index.js
 *
 * Automatically included in `./src/main.js`
 */
// Plugins
import vuetify from './vuetify'

/**
 * @param {import('vue').App} app
 */
export function registerPlugins(app) {
  app.use(vuetify)
  app.use(createRulesPlugin({}, vuetify.locale))
  const pinia = createPinia()
  pinia.use(piniaPluginPersistedstate)
  app.use(pinia)
  app.use(router)
}
