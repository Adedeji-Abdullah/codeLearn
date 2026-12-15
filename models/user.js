import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
    name: String,
    password: String,
    email: String,
    Use: String,
    googleId: String,
    githubId: String
})

export default mongoose.model('codeUser', userSchema)