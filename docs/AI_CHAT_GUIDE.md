# "Ask Skinora" — the AI chat box

A small chat at the bottom right of the shop. Customers ask about their skin or the shop in Bangla or English, and
**Google Gemini** answers. It suggests only products from your own shop that are in stock.

## How it works

```
Customer types a question            client/src/components/AiChatBox.jsx
        │  POST /api/ai/chat
        ▼
Our server                           server/src/routes/aiChatRoutes.js   (limits and address)
  1. reads the products from MongoDB  server/src/services/aiChatService.js
  2. adds our rules (the "prompt")
  3. asks Google Gemini  ──────────►  Gemini writes a text + the products it suggests
  4. checks every product against MongoDB
        │
        ▼
Answer + product cards in the chat
```

The names, prices and pictures on the cards come from the database, not from the AI. A product that the AI invents, or
that is sold out or hidden, is dropped. The text itself is written by the AI and can still be wrong.

## Settings (`server/.env`)

| Setting | Meaning |
|---|---|
| `GEMINI_API_KEY` | Your secret key from aistudio.google.com/apikey. **Empty = the chat box is hidden** |
| `GEMINI_MODEL` | Optional: another model name. If it does not answer, the default models are tried |

Restart the backend after changing `.env`. Never share the key or put it in the `client` folder.

## Common changes (all in `server/src/services/aiChatService.js`)

| I want to change… | Where |
|---|---|
| What the AI may and may not say | `instructions()` — plain English sentences |
| The Gemini models | `DEFAULT_MODELS` |
| How many products it suggests | `MAX_SUGGESTIONS` |
| Questions per visitor (20 in 5 minutes) | `chatLimiter` in `server/src/routes/aiChatRoutes.js` |
| Greeting, example questions, note under the box | `client/src/components/AiChatBox.jsx` |
| Colours and size | `.aichat…` at the end of `client/src/styles/website-design.css` |

## Privacy and safety

- Conversations are not saved by Skinora. A page refresh clears the chat.
- On Gemini's free tier, Google may use the text to improve its products. So accounts, orders and addresses are never
  sent, and emails and phone numbers typed in the chat are removed first.
- The chat says that it is AI, is not medical advice, and is for ages 18+ (a condition of the Gemini API).

## If it does not answer

| What you see | Reason |
|---|---|
| No "Ask AI" button | `GEMINI_API_KEY` is empty, or the backend was not restarted |
| "…answered many questions just now" | Google's free limit is reached. Wait; the rest of the shop works normally |
| "You have asked many questions" | Our own limit: 20 questions in 5 minutes |
| "…cannot answer right now" | No internet, a wrong key, or Google is busy. See `[AI chat]` lines in `logs/backend.log` |
