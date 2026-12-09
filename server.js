import mongoose from 'mongoose'
import cors from 'cors'
import express from 'express'
import dotenv from 'dotenv'

const app = express()
app.use(express.json())
app.use(cors())

dotenv.config()

app.get('/', (req,res) => {
    console.log("welcome")
})

app.listen(process.env.PORT, () => {
    try {
        mongoose.connect(process.env.MONGO_URL)
        console.log("Connected to MongoDB")
        console.log(`Server is running on port ${process.env.PORT}`)
    } catch (error) {
        console.log(error)
    }
})