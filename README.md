# Realtime Translation

A React + Tailwind UI for OpenAI's Realtime API, built as a single-page app that
streams microphone audio to `gpt-realtime`, listens for the translated audio
response, and visualises both streams as a flowing waveform with side-by-side
input/output transcripts.

## Layout

- **Header** — title, OpenAI API key field (password input), output language
  selector (Chinese, English, French, German, Hindi, Indonesian, Italian,
  Japanese, Korean), and Connect/Disconnect button. A small status line shows
  `Status`, `Mic`, and either "Awaiting speech" or a recording timer
  (`m:ss.d`).
- **Waveform** — full-width canvas with a six-column grid and a centred
  baseline. The user's microphone is rendered above the baseline; the
  translated TTS output is rendered below. The trace scrolls right-to-left.
  A "Live mode" indicator pulses while connected.
- **Transcripts** — two columns. Original speech streams into the left column;
  translated speech streams into the right column. Session ID is shown below.

## Local development

```bash
npm install
npm start
```

Paste your OpenAI API key, pick a target language, and click **Connect**.

> The key is sent directly from the browser to `https://api.openai.com/v1/realtime`
> for the SDP handshake and is stored in `localStorage` so you don't have to
> re-paste it. Use a key scoped to the Realtime API for this demo.

## How it works

`src/lib/realtimeClient.js` opens an `RTCPeerConnection`, attaches the user's
microphone track, creates an `oai-events` data channel, and POSTs the SDP
offer to the Realtime endpoint with `Authorization: Bearer <key>`. When the
data channel opens, it sends a `session.update` event that instructs the model
to act as a simultaneous interpreter for the selected language. Transcription
deltas (`conversation.item.input_audio_transcription.delta` /
`response.audio_transcript.delta`) feed the two transcript columns; the
remote audio track is piped through an `AnalyserNode` to drive the lower half
of the waveform, while a second analyser on the mic stream drives the upper
half.
