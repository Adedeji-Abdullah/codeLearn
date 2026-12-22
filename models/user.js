import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
    name: String,
    password: String,
    email: String,
    Use: String,
    googleId: String,
    githubId: String,
    emailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: String,
    emailVerificationExpiresAt: Date
})

export default mongoose.model('codeUser', userSchema)