import mongoose from 'mongoose'
import cors from 'cors'
import express from 'express'
import dotenv from 'dotenv'
import jwt from 'jsonwebtoken'
import nodemailer from 'nodemailer'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import codeUser from './models/user.js'

const app = express()
app.use(express.json())
app.use(cors({ origin: ['http://localhost:3000', 'https://code-learn-alpha-black.vercel.app'], allowedHeaders: ['Content-Type', 'Authorization']}))

dotenv.config()

const jwtSecret = process.env.JWT_SECRET
const apiBaseUrl = process.env.API_BASE_URL ?? `http://localhost:${process.env.PORT ?? 8000}`
const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000'
let smtpTransporter
const oauthProviders = {
    google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
        callbackUrl: new URL('/auth/google/callback', apiBaseUrl).toString()
    },
    github: {
        clientId: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        authorizationUrl: 'https://github.com/login/oauth/authorize',
        tokenUrl: 'https://github.com/login/oauth/access_token',
        callbackUrl: new URL('/auth/github/callback', apiBaseUrl).toString()
    }
}

function getSmtpTransporter() {
    const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM) {
        return null
    }

    const port = Number(process.env.SMTP_PORT ?? 587)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('SMTP_PORT must be a valid port number')
    }

    if (!smtpTransporter) {
        smtpTransporter = nodemailer.createTransport({
            host: SMTP_HOST,
            port,
            secure: process.env.SMTP_SECURE === undefined
                ? port === 465
                : process.env.SMTP_SECURE === 'true',
            auth: { user: SMTP_USER, pass: SMTP_PASSWORD }
        })
    }

    return smtpTransporter
}

async function sendVerificationEmail(user, token) {
    const transporter = getSmtpTransporter()
    if (!transporter) {
        throw new Error('SMTP email settings are incomplete')
    }

    const verificationUrl = new URL('/auth/verify-email', frontendUrl)
    verificationUrl.hash = new URLSearchParams({ token }).toString()

    await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: user.email,
        subject: 'Verify your CodeLearn email',
        text: `Hello ${user.name || 'learner'},\n\nVerify your email address by opening this link:\n${verificationUrl}\n\nThis link expires in one hour. If you did not create this account, you can ignore this email.`
    })
}

async function saveEmailVerificationToken(user) {
    const token = randomBytes(32).toString('hex')
    user.emailVerified = false
    user.emailVerificationTokenHash = createHash('sha256').update(token).digest('hex')
    user.emailVerificationExpiresAt = new Date(Date.now() + 60 * 60 * 1000)
    await user.save()
    return token
}

function oauthCallbackUrl(error, accessToken) {
    const url = new URL('/auth/callback', frontendUrl)
    url.hash = new URLSearchParams(
        accessToken ? { access_token: accessToken } : { error }
    ).toString()
    return url.toString()
}

function getCookie(req, name) {
    const cookie = req.headers.cookie?.split(';').find((item) => item.trim().startsWith(`${name}=`))
    return cookie ? cookie.trim().slice(name.length + 1) : ''
}

function signAccessToken(user) {
    if (!jwtSecret) {
        throw new Error('JWT_SECRET is not configured')
    }

    return jwt.sign(
        { sub: user._id.toString(), email: user.email },
        jwtSecret,
        { expiresIn: '1h' }
    )
}

async function findOrCreateOAuthUser(provider, profile) {
    const providerField = `${provider}Id`
    let user = await codeUser.findOne({ [providerField]: profile.id })

    if (!user) {
        user = await codeUser.findOne({ email: profile.email })
    }

    if (!user) {
        user = new codeUser({
            name: profile.name,
            email: profile.email,
            [providerField]: profile.id
        })
    } else if (user[providerField] && user[providerField] !== profile.id) {
        throw new Error('This email is already linked to a different provider account')
    } else {
        user[providerField] = profile.id
        if (!user.name && profile.name) {
            user.name = profile.name
        }
    }

    user.emailVerified = true
    await user.save()
    return user
}

async function getGoogleProfile(accessToken) {
    const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` }
    })
    if (!response.ok) {
        throw new Error('Google profile request failed')
    }

    const profile = await response.json()
    if (!profile.id || !profile.email || profile.verified_email !== true) {
        throw new Error('Google did not provide a verified email address')
    }

    return { id: String(profile.id), email: profile.email.toLowerCase(), name: profile.name }
}

async function getGitHubProfile(accessToken) {
    const headers = {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'codelearn'
    }
    const [userResponse, emailsResponse] = await Promise.all([
        fetch('https://api.github.com/user', { headers }),
        fetch('https://api.github.com/user/emails', { headers })
    ])

    if (!userResponse.ok || !emailsResponse.ok) {
        throw new Error('GitHub profile request failed')
    }

    const [githubUser, emails] = await Promise.all([
        userResponse.json(),
        emailsResponse.json()
    ])
    const email = emails.find((item) => item.primary && item.verified)?.email

    if (!githubUser.id || !email) {
        throw new Error('GitHub did not provide a verified email address')
    }

    return {
        id: String(githubUser.id),
        email: email.toLowerCase(),
        name: githubUser.name || githubUser.login
    }
}

function requireAuth(req, res, next) {
    if (!jwtSecret) {
        return res.status(500).json({ message: 'Server authentication is not configured' })
    }

    const authorization = req.headers.authorization
    const token = typeof authorization === 'string' ? authorization.replace(/^Bearer\s+/i, '') : ''

    if (!token) {
        return res.status(401).json({ message: 'Access token is required' })
    }

    try {
        req.user = jwt.verify(token, jwtSecret)
        next()
    } catch {
        return res.status(401).json({ message: 'Access token is invalid or expired' })
    }
}

app.get('/', (req,res) => {
    console.log("welcome")
})

app.get('/auth/:provider', (req, res) => {
    const { provider } = req.params
    const config = oauthProviders[provider]

    if (!config) {
        return res.status(404).json({ message: 'Unsupported sign-in provider' })
    }
    if (!config.clientId || !config.clientSecret || !jwtSecret) {
        return res.status(503).json({ message: `${provider} sign-in is not configured` })
    }

    const nonce = randomBytes(32).toString('hex')
    res.cookie('oauth_state', nonce, {
        httpOnly: true,
        secure: apiBaseUrl.startsWith('https://'),
        sameSite: 'lax',
        path: '/auth',
        maxAge: 10 * 60 * 1000
    })

    const state = jwt.sign(
        { provider, purpose: 'oauth', nonce },
        jwtSecret,
        { expiresIn: '10m', algorithm: 'HS256' }
    )
    const authorizationUrl = new URL(config.authorizationUrl)
    authorizationUrl.search = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: config.callbackUrl,
        response_type: 'code',
        scope: provider === 'google' ? 'openid email profile' : 'read:user user:email',
        state
    }).toString()

    return res.redirect(authorizationUrl.toString())
})

app.get('/auth/:provider/callback', async (req, res) => {
    const { provider } = req.params
    const config = oauthProviders[provider]
    const { code, state } = req.query
    const storedNonce = getCookie(req, 'oauth_state')
    res.clearCookie('oauth_state', {
        secure: apiBaseUrl.startsWith('https://'),
        sameSite: 'lax',
        path: '/auth'
    })

    if (!config || typeof code !== 'string' || typeof state !== 'string' || !jwtSecret) {
        return res.redirect(oauthCallbackUrl('oauth_failed'))
    }

    try {
        const stateClaims = jwt.verify(state, jwtSecret, { algorithms: ['HS256'] })
        if (
            typeof stateClaims !== 'object' ||
            stateClaims.provider !== provider ||
            stateClaims.purpose !== 'oauth' ||
            typeof stateClaims.nonce !== 'string' ||
            !/^[a-f0-9]{64}$/.test(storedNonce) ||
            !timingSafeEqual(Buffer.from(stateClaims.nonce), Buffer.from(storedNonce))
        ) {
            return res.redirect(oauthCallbackUrl('oauth_failed'))
        }

        const tokenResponse = await fetch(config.tokenUrl, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                client_id: config.clientId,
                client_secret: config.clientSecret,
                code,
                redirect_uri: config.callbackUrl
            })
        })
        const tokenData = await tokenResponse.json()
        if (!tokenResponse.ok || !tokenData.access_token) {
            throw new Error(`${provider} token exchange failed`)
        }

        const profile = provider === 'google'
            ? await getGoogleProfile(tokenData.access_token)
            : await getGitHubProfile(tokenData.access_token)
        const user = await findOrCreateOAuthUser(provider, profile)

        return res.redirect(oauthCallbackUrl(null, signAccessToken(user)))
    } catch (error) {
        console.error(`${provider} sign-in failed:`, error)
        return res.redirect(oauthCallbackUrl('oauth_failed'))
    }
})

app.post('/login', async (req, res) => {
    const { email, password } = req.body ?? {}

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(400).json({ message: 'Email and password are required' })
    }

    try {
        const user = await codeUser.findOne({ email: email.trim().toLowerCase() })

        if (!user || user.password !== password) {
            return res.status(401).json({ message: 'Invalid email or password' })
        }

        if (!user.emailVerified) {
            return res.status(403).json({
                code: 'email_not_verified',
                message: 'Verify your email before logging in'
            })
        }

        if (!jwtSecret) {
            return res.status(500).json({ message: 'Server authentication is not configured' })
        }

        const accessToken = signAccessToken(user)

        return res.status(200).json({
            message: 'Login successful',
            accessToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                Use: user.Use
            }
        })
    } catch (error) {
        console.error('Login failed:', error)
        return res.status(500).json({ message: 'Unable to log in right now' })
    }
})

app.get('/me', requireAuth, async (req, res) => {
    try {
        const user = await codeUser.findById(req.user.sub).select('name email Use')

        if (!user) {
            return res.status(401).json({ message: 'User no longer exists' })
        }

        return res.status(200).json({user})
    } catch (error) {
        console.error('Unable to fetch authenticated user:', error)
        return res.status(500).json({ message: 'Unable to authenticate user' })
    }
})

app.post('/register', async (req, res) => {
    const payload = req.body ?? {}
    const {name, email, password} = payload

    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(400).json({ message: 'Name, email, and password are required' })
    }

    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Enter a valid email address' })
    }

    try {
        if (!getSmtpTransporter()) {
            return res.status(503).json({ message: 'Email verification is not configured on the server' })
        }
    } catch (error) {
        console.error('Email verification configuration is invalid:', error)
        return res.status(503).json({ message: 'Email verification is not configured correctly' })
    }

    let user
    let token
    try {
        const existingUser = await codeUser.findOne({ email: normalizedEmail })
        if (existingUser) {
            return res.status(409).json({ message: 'An account with this email already exists' })
        }

        user = new codeUser({
            name: name.trim(),
            email: normalizedEmail,
            password,
            emailVerified: false
        })
        token = await saveEmailVerificationToken(user)
    } catch (error) {
        console.error('Registration failed:', error)
        if (error?.code === 11000) {
            return res.status(409).json({ message: 'An account with this email already exists' })
        }
        return res.status(500).json({ message: 'Unable to register right now' })
    }

    try {
        await sendVerificationEmail(user, token)
        return res.status(201).json({ message: 'Verification email sent. Check your inbox to complete registration.' })
    } catch (error) {
        console.error('Registration email delivery failed:', error)
        return res.status(502).json({ message: 'Unable to send a verification email. Please try again.' })
    }
})

app.post('/resend-verification', async (req, res) => {
    const { email } = req.body ?? {}
    if (typeof email !== 'string' || !email.trim()) {
        return res.status(400).json({ message: 'Email is required' })
    }

    try {
        if (!getSmtpTransporter()) {
            return res.status(503).json({ message: 'Email verification is not configured on the server' })
        }

        const user = await codeUser.findOne({ email: email.trim().toLowerCase() })
        if (!user || user.emailVerified) {
            return res.status(200).json({ message: 'If that account needs verification, a new email has been sent.' })
        }

        const token = await saveEmailVerificationToken(user)
        try {
            await sendVerificationEmail(user, token)
        } catch (error) {
            console.error('Verification email delivery failed:', error)
            return res.status(502).json({ message: 'Unable to send a verification email. Please try again.' })
        }
        return res.status(200).json({ message: 'If that account needs verification, a new email has been sent.' })
    } catch (error) {
        console.error('Unable to prepare verification email:', error)
        return res.status(500).json({ message: 'Unable to resend the verification email right now' })
    }
})

app.post('/verify-email', async (req, res) => {
    const { token } = req.body ?? {}
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
        return res.status(400).json({ message: 'This verification link is invalid or expired' })
    }

    try {
        const tokenHash = createHash('sha256').update(token).digest('hex')
        const user = await codeUser.findOneAndUpdate(
            {
                emailVerificationTokenHash: tokenHash,
                emailVerificationExpiresAt: { $gt: new Date() },
                emailVerified: false
            },
            {
                $set: { emailVerified: true },
                $unset: {
                    emailVerificationTokenHash: '',
                    emailVerificationExpiresAt: ''
                }
            },
            { new: true }
        )

        if (!user) {
            return res.status(400).json({ message: 'This verification link is invalid or expired' })
        }

        return res.status(200).json({ message: 'Email verified. You can now sign in.' })
    } catch (error) {
        console.error('Email verification failed:', error)
        return res.status(500).json({ message: 'Unable to verify your email right now' })
    }
})

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URL)
        console.log("Connected to MongoDB")
        app.listen(process.env.PORT, () => {
            console.log(`Server is running on port ${process.env.PORT}`)
        })
    } catch (error) {
        console.error('Unable to connect to MongoDB:', error)
        process.exitCode = 1
    }
}

startServer()