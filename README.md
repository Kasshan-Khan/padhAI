# padhAI

A study space for JEE, NEET and engineering students. Give it a lecture or a chapter and it writes your notes, makes flashcards, sets questions, remembers your mistakes and plans the hours you have. Banku, the AI tutor, answers questions along the way.

## What it does

**Today** is the home screen. It shows one thing to do next, picked from your tasks, due cards and weak topics, and a sun that climbs as you get closer to your focus goal for the day. Under it are four ways to study: make notes, practice, revise and ask a doubt.

**Learn**
- **Notes maker**: revision notes from a YouTube lecture, a PDF, a Word file or pasted text. Edit, print or download them, then turn them into flashcards or a quiz.
- **Formula sheets**: the formulas and facts worth knowing by heart, for every subject. Search, print, or make a deck from any block.
- **Lectures and Teachers**: free YouTube playlists and channels for each course.

**Practice**
- **Ask Banku with a photo**: send a picture of a question and get it solved step by step. Save any answer to your notes.
- **Questions**: 300 built-in questions with reasons, in sets of 10, 20 or 30, plus AI questions on any topic you type. Practice with answers as you go, or sit a timed mock with +4 and −1 marking.
- **Mistake book**: every wrong answer lands here and leaves when you get it right.
- **Flashcards**: cards you know come back later, cards you forget come back sooner. Paste your own list, or download a deck for Anki.

**Plan**
- **Chapters**: the whole syllabus as an answer sheet. Fill L, P and R as you learn, practice and revise.
- **Tasks** that can repeat every day or week, **Focus timer** (with rain, waves or a low hum while you focus) and **Priorities** (an Eisenhower matrix), sorted by due date or by AI.

**Progress** shows half a year of study days, your accuracy, and the topics to work on next.

Once you have signed in, the app opens without internet too. Saved notes, flashcards, formula sheets and the question bank keep working. Banku needs a connection.

It also has a day and a night look, a phone layout, search on `Ctrl K` for notes, formulas and chapters, and voice input and spoken answers in the chat. Banku can write in English, Hinglish or Hindi.

## Where data is kept

Accounts (name, email, hashed password, course) are in MongoDB. Tasks, notes, decks, scores and chat are kept in the browser, separately for each account.

In **Settings**, a student can choose to keep their study data in their account too. It is then the same on every device where this is on. The backend stores it in a MongoDB collection called `studydatas`. When two devices change things at the same time, the browser joins both sets of changes. The chat stays on the device. Settings can also delete the copy in the account, and download or restore a backup file.

## How it fits together

| Folder | What it is | Port |
|---|---|---|
| `padhAI_frontend` | React 19, Vite, Tailwind, daisyUI | 5173 |
| `padhAI_backend` | Express 5, MongoDB, JWT login, prompts and checks | 5000 |
| `padhAi_model` | Flask server that reads transcripts and PDFs and calls Gemini | 8000 |

The browser talks only to the Node backend. The backend talks to the Python server, which holds the Gemini key.

## Run it on your computer

You need Node 20.19 or newer, Python 3.9 or newer, and a MongoDB database (local or Atlas). Each folder has a `.env.example` that lists its settings. Copy it to `.env` and fill it in.

**1. Python AI server**
```bash
cd padhAi_model
pip install -r requirements.txt
python server.py
```

**2. Node backend**
```bash
cd padhAI_backend
npm install
npm start
```

**3. Frontend**
```bash
cd padhAI_frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Settings

| Where | Name | Needed | What it is |
|---|---|---|---|
| model | `GOOGLE_API_KEY` | yes | Gemini API key |
| model | `GEMINI_MODEL` | | Defaults to `gemini-2.5-flash-lite` |
| model | `HOST`, `PORT` | | Default to `127.0.0.1` and `8000` for `python server.py` |
| backend | `MONGO_URI` | yes | MongoDB connection string |
| backend | `ACCESS_TOKEN_SECRET` | yes | A long random string that signs logins |
| backend | `PYTHON_SERVER_URL` | in production | Address of the Python server |
| backend | `GOOGLE_CLIENT_ID` | | For Google sign-in |
| backend | `CORS_ORIGINS` | | Production sites that may use the API, separated by commas. Empty means any |
| backend | `JWT_EXPIRES_IN` | | How long a login lasts. Defaults to `1d` |
| backend | `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, `AI_RATE_LIMIT_MAX` | | Requests per visitor in 15 minutes: 300 in all, 20 failed logins, 60 AI requests |
| frontend | `VITE_API_URL` | yes | Address of the Node backend |
| frontend | `VITE_GOOGLE_CLIENT_ID` | | Leave empty to hide Google sign-in |

## Deploy

**Python server (Render)**: root directory `padhAi_model`, build `pip install -r requirements.txt`, start `gunicorn --timeout 120 server:app`. AI answers can take longer than gunicorn's usual 30 seconds.

**Node backend (Render)**: root directory `padhAI_backend`, build `npm install`, start `node app.js`. Set `NODE_ENV=production`, `PYTHON_SERVER_URL` and `CORS_ORIGINS`.

**Frontend (Vercel)**: root directory `padhAI_frontend`, preset Vite. Set `VITE_API_URL`. `vercel.json` sends every address to the app, so refreshing a page works.

**Keeping the database awake**: MongoDB Atlas pauses a free cluster that nobody uses for about a month. Once a day Vercel runs `padhAI_frontend/api/keep-awake.js`, which asks the backend to read from the database. You can see each run in Vercel under Settings, Cron Jobs, or open `/api/keep-awake` on your site to run it yourself.

## Security

- Passwords are hashed with bcrypt and need at least 8 characters. Logins are signed tokens.
- Login, AI and general requests each have their own rate limit.
- AI replies are drawn as text, never as HTML, so an answer cannot run code in the page.
- Errors sent to the browser never include server details.

## Photos

The photos are in `padhAI_frontend/src/assets/photos`. All of them are free to use (CC0 or the Unsplash licence). `src/lib/photos.js` lists who took each one and where it came from. To change a photo, replace its file and update that list.

## Check your changes

```bash
cd padhAI_frontend
npm run lint
npm run build
```

The offline copy is only made by the built app, so it does not get in the way during development. To try it, run `npm run build`, then `npm run preview`.
