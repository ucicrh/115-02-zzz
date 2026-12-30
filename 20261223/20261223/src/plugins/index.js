/**
 * plugins/index.js
 *
 * Automatically included in `./src/main.js`
 */
// Plugins
import { createRulesPlugin } from 'vuetify'
import router from '../router'
import pinia from '../stores'
import vuetify from './vuetify'

/**
 * @param {import('vue').App} app
 */
export function registerPlugins(app) {
  app.use(vuetify)
  app.use(createRulesPlugin({}, vuetify.locale))
  app.use(pinia)
  app.use(router)
}
