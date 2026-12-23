import { createPinia } from 'pinia'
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
  app.use(createPinia())
  app.use(router)
}
