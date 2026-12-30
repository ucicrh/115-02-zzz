import 'dotenv/config'
import mongoose from 'mongoose'
import express from 'express'
import User from './user.js'
import { StatusCodes } from 'http-status-codes'
import { MongoServerError } from 'mongodb'
import validator from 'validator'

// 連線資料庫
mongoose
  .connect(process.env.DB_URL)
  .then(() => {
    console.log('資料庫連線成功')
  })
  .catch((error) => {
    console.error(error)
  })

// 建立網頁伺服器
const app = express()
// 設定 express 解析傳入的 json 資料
app.use(express.json())

// app.請求方式(路徑, 處理)
// req = request = 進來的請求
// res = response = 出去的回應
app.post('/', async (req, res) => {
  try {
    const user = await User.create({
      account: req.body.account,
      email: req.body.email,
    })

    res.status(StatusCodes.CREATED).json({
      success: true,
      result: user,
    })
  } catch (error) {
    console.log(error)

    // Schema 的驗證錯誤
    if (error instanceof mongoose.MongooseError.ValidationError) {
      res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: Object.values(error.errors)[0].message,
      })
    }
    // 重複錯誤
    else if (error instanceof MongoServerError && error.code === 11000) {
      res.status(StatusCodes.CONFLICT).json({
        success: false,
        message: '帳號或信箱重複',
      })
    }
    // 其他錯誤
    else {
      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: '伺服器錯誤',
      })
    }
  }
})

app.get('/', async (req, res) => {
  try {
    const users = await User.find()

    res.status(StatusCodes.OK).json({
      success: true,
      result: users,
    })
  } catch (error) {
    console.log(error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: '伺服器錯誤',
    })
  }
})

app.get('/:id', async (req, res) => {
  // 通常用在指定 id
  // localhost:4000/123
  // req.params = { id: 123 }
  // 通常用在搜尋條件
  // localhost:4000/?aaa=111&bbb=222
  // req.query = { aaa: 111, bbb: 222 }

  try {
    // 檢查網址的 id 是不是符合格式
    if (!validator.isMongoId(req.params.id)) {
      throw new Error('ID')
    }

    const user = await User.findById(req.params.id).orFail(new Error('NOTFOUND'))

    res.status(StatusCodes.OK).json({
      success: true,
      result: user,
    })
  } catch (error) {
    console.log(error)
    if (error instanceof Error && error.message === 'ID') {
      res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '格式錯誤',
      })
    } else if (error instanceof Error && error.message === 'NOTFOUND') {
      res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到',
      })
    } else {
      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: '伺服器錯誤',
      })
    }
  }
})

app.patch('/:id', async (req, res) => {
  try {
    if (!validator.isMongoId(req.params.id)) {
      throw new Error('ID')
    }

    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      // 預設回傳舊資料，改設定回傳更新後的資料
      returnDocument: 'after',
      // 執行內建驗證
      runValidators: true,
    }).orFail(new Error('NOTFOUND'))

    res.status(StatusCodes.OK).json({
      success: true,
      result: user,
    })
  } catch (error) {
    console.log(error)
    if (error instanceof Error && error.message === 'ID') {
      res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '格式錯誤',
      })
    } else if (error instanceof Error && error.message === 'NOTFOUND') {
      res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到',
      })
    } else if (error instanceof mongoose.MongooseError.ValidationError) {
      res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: Object.values(error.errors)[0].message,
      })
    }
    // 重複錯誤
    else if (error instanceof MongoServerError && error.code === 11000) {
      res.status(StatusCodes.CONFLICT).json({
        success: false,
        message: '帳號或信箱重複',
      })
    }
    // 其他錯誤
    else {
      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: '伺服器錯誤',
      })
    }
  }
})

app.delete('/:id', async (req, res) => {
  try {
    if (!validator.isMongoId(req.params.id)) {
      throw new Error('ID')
    }

    await User.findByIdAndDelete(req.params.id).orFail(new Error('NOTFOUND'))

    res.status(StatusCodes.OK).json({
      success: true,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'ID') {
      res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '格式錯誤',
      })
    } else if (error instanceof Error && error.message === 'NOTFOUND') {
      res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到',
      })
    } else {
      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: '伺服器錯誤',
      })
    }
  }
})

// 監聽 4000
app.listen(4000, () => {
  console.log('伺服器啟動')
})
