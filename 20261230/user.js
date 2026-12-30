import { Schema, model } from 'mongoose'
import validator from 'validator'

// 定義 collection 的結構
const schema = new Schema(
  {
    // 欄位名稱
    account: {
      // 資料型態
      type: String,
      // mongoose 內建驗證
      // https://mongoosejs.com/docs/validation.html#built-in-validators
      required: [true, '帳號必填'],
      minLength: [4, '帳號太短'],
      maxLength: [20, '帳號太長'],
      // 自訂驗證
      validate: {
        validator: (value) => {
          return validator.isAlphanumeric(value)
        },
        message: '帳號格式錯誤',
      },
      // 建立索引，避免欄位值重複
      unique: true,
      // 自動移除前後空白
      trim: true,
    },
    email: {
      type: String,
      required: [true, '信箱必填'],
      validate: {
        validator: (value) => {
          return validator.isEmail(value)
        },
        message: '信箱格式錯誤',
      },
      unique: true,
      trim: true,
    },
  },
  {
    // 自動建立 createdAt 和 updatedAt 欄位
    // https://mongoosejs.com/docs/guide.html#timestamps
    timestamps: true,
  },
)

// 將資料結構轉換成操作資料庫的 model
// model(collection名, schema)
// collection名會自動轉成英文的複數
export default model('users', schema)
