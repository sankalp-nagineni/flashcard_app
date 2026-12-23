// Run with: npm test
// Signs fake Google tokens with a local key, so no network or database is needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import express from 'express'
import jwt from 'jsonwebtoken'
import { OAuth2Client } from 'google-auth-library'

process.env.GOOGLE_CLIENT_ID = 'test-client'
process.env.JWT_SECRET = 'test-secret'
// Unreachable database: a token that passes verification fails later with a 500
process.env.DATABASE_URL = 'postgres://nobody@127.0.0.1:1/none'

const pems = { type: 'spki', format: 'pem' }
const keys = () => generateKeyPairSync('rsa', {
  modulusLength: 2048, publicKeyEncoding: pems,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
})
const google = keys()
const attacker = keys()
OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => ({
  certs: { k1: google.publicKey }, format: 'PEM',
})

const { default: authRoutes } = await import('../src/routes/auth.js')
const app = express()
app.use(express.json())
app.use('/api/auth', authRoutes)
const server = app.listen(0)
test.after(() => server.close())

const sign = (key, audience = 'test-client', claims = {}) => jwt.sign(
  { sub: '1', email: 'a@example.com', email_verified: true, ...claims }, key,
  { algorithm: 'RS256', keyid: 'k1', audience, issuer: 'https://accounts.google.com', expiresIn: '1h' },
)
const login = async (credential) => (await fetch(
  `http://127.0.0.1:${server.address().port}/api/auth/google`,
  { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential }) },
)).status

test('rejects a token not signed by Google', async () => {
  assert.equal(await login(sign(attacker.privateKey)), 403)
})
test('rejects a token issued for another app', async () => {
  assert.equal(await login(sign(google.privateKey, 'other-client')), 403)
})
test('rejects an unverified email', async () => {
  assert.equal(await login(sign(google.privateKey, 'test-client', { email_verified: false })), 400)
})
test('a properly signed token gets past verification', async () => {
  assert.equal(await login(sign(google.privateKey)), 500) // reaches the (unreachable) database
})
