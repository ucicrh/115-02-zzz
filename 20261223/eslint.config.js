import vuetify from 'eslint-config-vuetify'
import prettierRecommended from 'eslint-plugin-prettier/recommended'

export default vuetify(
  {
    ts: false,
  },
  {
    ignores: ['src/typed-router.d.ts', 'dist'],
  },
  // 必須放最後：關掉與 Prettier 衝突的規則，並把 Prettier 格式問題當成 ESLint 錯誤
  prettierRecommended,
)
