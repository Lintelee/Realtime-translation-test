const REALTIME_URL = "https://api.openai.com/v1/realtime";
const DEFAULT_MODEL = "gpt-realtime";

const TRANSLATOR_INSTRUCTIONS = (target) =>
  `You are a simultaneous interpreter. Listen to the user's speech in any language and translate it faithfully into ${target}. Output ONLY the translation as natural spoken ${target}. Do not greet, comment, summarize, or ask questions. Begin translating as soon as you understand a phrase; keep up with the speaker.`;

export function createRealtimeClient(handlers) {
  let pc = null;
  let dc = null;
  let micStream = null;
  let remoteStream = null;
  let audioCtx = null;
  let inputAnalyser = null;
  let outputAnalyser = null;
  let inputSource = null;
  let outputSource = null;
  let remoteAudioEl = null;
  let connected = false;

  const safe = (fn, ...args) => {
    if (typeof fn === "function") {
      try {
        fn(...args);
      } catch (err) {
        // swallow handler errors so they don't break the WebRTC pipeline
        console.error("realtime handler error", err);
      }
    }
  };

  const send = (event) => {
    if (dc && dc.readyState === "open") {
      dc.send(JSON.stringify(event));
    }
  };

  const updateLanguage = (target) => {
    send({
      type: "session.update",
      session: {
        instructions: TRANSLATOR_INSTRUCTIONS(target),
        input_audio_transcription: { model: "whisper-1" },
        turn_detection: {
          type: "server_vad",
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 500,
          create_response: true,
        },
        modalities: ["audio", "text"],
      },
    });
  };

  const handleEvent = (raw) => {
    let evt;
    try {
      evt = JSON.parse(raw);
    } catch {
      return;
    }
    switch (evt.type) {
      case "session.created":
      case "session.updated":
        if (evt.session?.id) safe(handlers.onSessionId, evt.session.id);
        break;
      case "conversation.item.input_audio_transcription.delta":
        safe(handlers.onInputDelta, evt.item_id, evt.delta || "");
        break;
      case "conversation.item.input_audio_transcription.completed":
        safe(handlers.onInputDone, evt.item_id, evt.transcript || "");
        break;
      case "response.audio_transcript.delta":
        safe(handlers.onOutputDelta, evt.response_id, evt.delta || "");
        break;
      case "response.audio_transcript.done":
        safe(handlers.onOutputDone, evt.response_id, evt.transcript || "");
        break;
      case "response.done":
        safe(handlers.onResponseDone, evt.response);
        break;
      case "error":
        safe(handlers.onError, evt.error?.message || "Realtime error");
        break;
      default:
        break;
    }
  };

  const connect = async ({ apiKey, language, model = DEFAULT_MODEL }) => {
    if (!apiKey) throw new Error("Missing API key");
    if (connected) throw new Error("Already connected");

    pc = new RTCPeerConnection();

    remoteStream = new MediaStream();
    pc.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        remoteStream.addTrack(track);
      });
      if (!remoteAudioEl) {
        remoteAudioEl = document.createElement("audio");
        remoteAudioEl.autoplay = true;
        remoteAudioEl.playsInline = true;
        document.body.appendChild(remoteAudioEl);
      }
      remoteAudioEl.srcObject = remoteStream;

      if (audioCtx && !outputSource) {
        outputSource = audioCtx.createMediaStreamSource(remoteStream);
        outputAnalyser = audioCtx.createAnalyser();
        outputAnalyser.fftSize = 1024;
        outputSource.connect(outputAnalyser);
        safe(handlers.onAnalysers, { input: inputAnalyser, output: outputAnalyser });
      }
    };

    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    micStream.getTracks().forEach((track) => pc.addTrack(track, micStream));

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    inputSource = audioCtx.createMediaStreamSource(micStream);
    inputAnalyser = audioCtx.createAnalyser();
    inputAnalyser.fftSize = 1024;
    inputSource.connect(inputAnalyser);
    safe(handlers.onAnalysers, { input: inputAnalyser, output: outputAnalyser });

    dc = pc.createDataChannel("oai-events");
    dc.onopen = () => {
      updateLanguage(language);
      safe(handlers.onOpen);
    };
    dc.onmessage = (e) => handleEvent(e.data);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    const res = await fetch(
      `${REALTIME_URL}?model=${encodeURIComponent(model)}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/sdp",
          "OpenAI-Beta": "realtime=v1",
        },
        body: offer.sdp,
      }
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`OpenAI handshake failed (${res.status}): ${text}`);
    }

    const answer = { type: "answer", sdp: await res.text() };
    await pc.setRemoteDescription(answer);
    connected = true;
  };

  const disconnect = () => {
    try {
      dc?.close();
    } catch {}
    try {
      pc?.getSenders().forEach((s) => s.track && s.track.stop());
      pc?.close();
    } catch {}
    micStream?.getTracks().forEach((t) => t.stop());
    if (remoteAudioEl) {
      remoteAudioEl.srcObject = null;
      remoteAudioEl.remove();
      remoteAudioEl = null;
    }
    try {
      audioCtx?.close();
    } catch {}
    pc = null;
    dc = null;
    micStream = null;
    remoteStream = null;
    audioCtx = null;
    inputAnalyser = null;
    outputAnalyser = null;
    inputSource = null;
    outputSource = null;
    connected = false;
  };

  return { connect, disconnect, updateLanguage };
}
