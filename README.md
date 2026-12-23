# Flashcard App

**I built this because Quizlet started charging too much.**

A full-stack study app with image cards, three study modes, progress tracking and public sets that other people can copy.

**Status:** runs locally. There is no public version right now.

## Study modes

- **Learn:** multiple choice. Cards you miss come up more often.
- **Write:** type the answer. Capital letters and punctuation don't matter, but spelling does.
- **Test:** a timed quiz.

There's also confetti when you get 100%.

## How it's built

| Part | Tool |
|---|---|
| Frontend | React and Vite |
| Backend | Express |
| Database | PostgreSQL |
| Sign-in | Google |

**Choosing what to study:** each card gets a weight based on your past accuracy. New cards start high, and cards you usually get right drop but never reach zero.

**A security bug I fixed:** the first version read Google's sign-in token without checking that Google had signed it, so a fake token could have worked. The server now checks the signature, the intended app and that the email is verified. It also won't start without its own secret key. `backend/test/auth.test.js` covers these token checks.

## Run it

You need Node 20.6+, PostgreSQL and a Google OAuth client ID.

```bash
git clone https://github.com/sankalp-nagineni/flashcard_app.git
cd flashcard_app
createdb flashcard_db

# Terminal 1
cd backend
npm install
cp .env.example .env        # then fill it in
npm run dev

# Terminal 2, from the project folder
cd frontend
npm install
npm run dev
```

Create `frontend/.env` before starting the frontend:

```env
VITE_API_URL=http://localhost:3001/api
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

Tables are created the first time the backend starts. Run the sign-in tests with `npm test` in `backend`.

## Limitations

- Sign-in is the only part with automated tests.
- Images are stored in the database, which wouldn't scale to many users.
