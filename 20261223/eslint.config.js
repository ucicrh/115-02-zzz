import eslintConfigPrettier from 'eslint-config-prettier/flat'
import vuetify from 'eslint-config-vuetify'

export default vuetify(
  {
    ts: false,
  },
  eslintConfigPrettier,
  {
    rules: {
      'antfu/top-level-function': 'off',
    },
  },
)
