# Dot AI
Business chatbot prototype with a glass-inspired design, animated orb, scroll reveals, chat history and a working backend.
- Frontend: src/page.html, src/design.css; client behavior and classifier are assembled by scripts/generate.mjs.
- Server: worker/index.js (generated Cloudflare Worker ESM).
- Chat API: POST /api/chat with JSON { "message": "Explain machine learning" }, returns reply and model.
- Health: GET /api/health.
- Chat history is stored locally in the browser; the backend does not store requests.
- Demo model: Naive Bayes intent classification, not a generative LLM. API credentials for any future LLM should live in server environment secrets, never browser code.
Build: npm run build; validate: npm run validate; preview: npm run dev.

## Generative AI integration (pending credentials)
Groq is the preferred provider when a secret named `GROQ_API_KEY` is configured. Obtain a key from https://console.groq.com/keys under a Free plan project and save it as a hosted runtime secret (not in source or chat). The default model is `openai/gpt-oss-20b` served via Groq Chat Completions, with low reasoning effort and 900 completion tokens. Groq enforces project/organization quotas; keep the project on the Free plan. Rate limit responses are reported honestly and do not retry automatically. The app limits Groq requests to four per signed-in user per minute per worker isolate; this is not a durable global spending cap. No real AI call is made until a key is configured. 

The backend also supports OpenAI's Responses API. The intended default is GPT-6 Luna. Configure OPENAI_API_KEY as a secret only, OPENAI_MODEL optionally, and DOT_AI_ENABLED=true after approval. Do not expose the key in HTML, JavaScript delivered to browsers, or source control. The public site still requires sign-in for chat, and the generative endpoint requires a signed-in Sites identity. Context is capped at 8 previous messages and output at 900 tokens. Local per-worker rate limiting is not a durable spending cap; set provider project budgets and production-grade limits before broader access. To test, run npm run build and node scripts/test-api.mjs, which does not contact OpenAI.

## Authentication
Anonymous visitors are redirected to the Dot AI login page; the button uses the hosted Sites ChatGPT sign-in route. The backend also rejects unauthenticated API requests. The chat workspace uses a hashed Site-specific account ID to separate browser-local conversation histories. Old anonymous browser chats remain available for explicit import. Sign-out uses the hosted Sites sign-out route. This is not a custom password database or cross-device history sync.

## File attachment and analysis
Attach one UTF-8 TXT, Markdown, CSV, JSON or LOG file (up to 256 KiB) using the paperclip in the chat composer. Local mode extracts matching passages, selects representative excerpts and computes numeric CSV summaries. The original text lives in browser memory, not persistent storage; attachment names, questions and answers are saved in the existing account-scoped local history. Remove the file or switch conversations to clear the attachment. If a generative provider is configured, a separate opt-in checkbox allows sending file text (at most 10,000 characters) to that provider. File-specific local history is excluded from ordinary provider context. Text-based PDFs are supported (up to 4 MB, 50 pages). Images, Office files and OCR are not supported. Run `node scripts/test-files.mjs` after building.

## Hands-free voice conversation
Open Live voice from the header or voice-input dialog, select the conversation language and one of four reply styles, then start the conversation. Browser SpeechRecognition listens once per turn, the transcript is submitted to the same authenticated chat backend, and SpeechSynthesis reads the answer before listening again. Pause or End call stops the microphone and playback; hiding the page pauses the call. Voice presets are saved per browser account and can be previewed from Settings. Actual voices vary by device, installed voice packs, and browser. Voice recognition services may process audio; the site itself does not record or store audio. The real AI provider remains optional; demo mode only covers selected topics. This is turn-based, not a streaming low-latency voice model. Run `node scripts/test-voice.mjs` for mocked lifecycle tests.

## Bilingual chat and voice switching
The Chat & voice language setting explicitly selects Hindi or English responses in both typed chat and voice sessions. The local demo now recognizes common Hindi/Hinglish prompts and provides Hindi versions of its supported responses, including a deep learning comparison. Generative providers get a language-specific instruction. Actual installed speakers vary by locale; the settings display the selected speaker and indicate when multiple profiles share one speaker. Four distinct pitch/rate presets remain available. The voice panel is compact and pauses when hidden.
 
## AI image creator
The image button on the navigation rail opens a prompt-to-image workspace. The authenticated server calls the legacy keyless Pollinations endpoint (image.pollinations.ai, deprecated), or gen.pollinations.ai when POLLINATIONS_API_KEY is set. The provider's Sana model supports small square, portrait and landscape images. A 45-second cooldown applies per user; provider limits also apply; prompts are sent only when the visitor clicks Generate. Images are temporary in the browser and downloadable. No image is fabricated when the provider fails. Run `node scripts/test-images.mjs` after building.

The home orb opens Live Voice Conversation directly. Explicit requests such as “create a image from cat” or “बिल्ली की तस्वीर बनाओ” in ordinary chat are recognized as image requests, not sent to the text classifier. Images render in the chat with download and editable variation controls. A bounded account-scoped browser-local IndexedDB cache retains the latest 12 images; separately download anything you want to keep permanently. The free provider's cooldown is shared by the chat and image creator.

## Productivity workspace
Image Gallery saves up to 12 recent generated images per browser account, including creations from chat and Image Studio. The export control creates a TXT or Markdown transcript, prints to PDF via the browser, and copies or uses native device sharing without publishing a share link. Data is stored locally; the user decides what to export. Business Knowledge Base stores user-added FAQ pairs separately from the chat classifier and answers matched questions from those entries. The AI model status page shows the configured provider and lets the user explicitly test it when a secure key exists. It does not request API keys via the public UI. 

## Deployment warning
Login relies on the `oai-authenticated-*` headers set by ChatGPT Sites. On any other host these can be forged: add real authentication first. Rate limits are in memory only.
