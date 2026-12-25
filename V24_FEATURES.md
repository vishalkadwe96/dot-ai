# Dot AI V24: current implementation

- Responsive frontend with Pink Glass, Dark Nebula and Blue Sky. Account-scoped interface preferences; continuous immersive effects in Smooth/Enhanced and static Lite mode.
- Chat with server-side Naive Bayes demo (limited topics), local suggestions, history, bilingual Hindi/English reply settings, and animated processing state. Optional Groq/OpenAI integration requires secure provider credentials.
- Hosted ChatGPT login/sign-out. This repository does not include a custom identity provider, password database or cross-device chat database.
- Browser voice input and turn-by-turn live voice with Alex, Ethan, Olivia and Emma; installed device voices determine actual sound. No stored voice recordings. Browser speech services may process audio.
- Prompt-to-image via the Pollinations Classic Sana service, gallery of up to 12 local images, preview/download, variations and chat generation. Shared provider rate limits apply.
- File analysis: text formats TXT, MD, CSV, JSON, LOG up to 256 KB; PDF text extraction up to 4 MB and 50 pages. Scanned PDFs/OCR not supported. Optional explicit consent to send extracted text to configured generative provider.
- Account-local FAQ knowledge base and matching, transcript export (TXT/Markdown/Print/PDF)/copy/share and model status.
- The generated Worker includes built-in PDF.js assets. The source README contains some earlier implementation notes; this document and the release changelog describe the current V24 version.
