"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import {
  LiveKitRoom, PreJoin, VideoConference, useConnectionState, type LocalUserChoices,
} from "@livekit/components-react";
import { ConnectionState, DisconnectReason } from "livekit-client";
import { Shell } from "../../shell";
import { invoke, roomPattern, serverUrl } from "../../api";

function ConnectionNotice() {
  const state = useConnectionState();
  if (state === ConnectionState.Connected) return null;
  return <div role="status" className="notice">
    {state === ConnectionState.Reconnecting || state === ConnectionState.SignalReconnecting
      ? "Connection lost. Reconnecting…" : "Connecting…"}
  </div>;
}

function validName({ username }: LocalUserChoices) {
  const name = username.trim();
  return name.length > 0 && name.length <= 64 && !/[\p{Cc}\p{Cs}]/u.test(name) && /[^\p{Cf}\p{Z}]/u.test(name);
}

type Stage = "preview" | "joining" | "call" | "left" | "lost" | "invalid";

export default function Meeting({ room }: { room: string }) {
  const [stage, setStage] = useState<Stage>(roomPattern.test(room) ? "preview" : "invalid");
  const [choices, setChoices] = useState<LocalUserChoices>();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const connected = useRef(false);
  const previewError = useCallback((e: Error) => {
    setWarning(e.name === "NotAllowedError"
      ? "Camera or microphone permission denied. Allow access in browser settings and reload, or join with devices off."
      : "Camera or microphone unavailable. Check your devices or join with devices off.");
  }, []);
  const callError = useCallback(() => {
    if (connected.current) setWarning("Can’t access a device. Check browser permissions and try again.");
    else setStage("lost");
  }, []);

  async function join(values: LocalUserChoices) {
    if (stage !== "preview") return;
    setStage("joining");
    setError("");
    setChoices({ ...values, username: values.username.trim() });
    connected.current = false;
    try {
      const jwt = await invoke("get-token", { room, name: values.username.trim() });
      if (!jwt) return setStage("invalid");
      setToken(jwt);
      setWarning("");
      setStage("call");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t join. Please try again.");
      setStage("preview");
    }
  }

  if (stage === "call" && choices) {
    return <LiveKitRoom data-lk-theme="default" className="call" serverUrl={serverUrl} token={token}
      audio={choices.audioEnabled && (choices.audioDeviceId ? { deviceId: choices.audioDeviceId } : true)}
      video={choices.videoEnabled && (choices.videoDeviceId ? { deviceId: choices.videoDeviceId } : true)}
      onConnected={() => { connected.current = true; }}
      onError={callError}
      onMediaDeviceFailure={() => setWarning("Camera or microphone unavailable. Check browser permissions.")}
      onDisconnected={reason => {
        if (reason === DisconnectReason.ROOM_DELETED || reason === DisconnectReason.ROOM_CLOSED) setStage("invalid");
        else setStage(reason === DisconnectReason.CLIENT_INITIATED && connected.current ? "left" : "lost");
      }}>
      <ConnectionNotice/>
      {warning && <button className="notice" onClick={() => setWarning("")}>{warning} ×</button>}
      <VideoConference/>
    </LiveKitRoom>;
  }

  if (stage === "preview" || stage === "joining") {
    return <Shell><section className="panel content preview" data-lk-theme="default">
      <h1>Ready to join?</h1>
      <p>Enter your name and check your devices.</p>
      <div inert={stage === "joining"}>
        <PreJoin defaults={choices} persistUserChoices={false} userLabel="Your name (up to 64 characters)"
          joinLabel={stage === "joining" ? "Joining…" : "Join"} onValidate={validName}
          onSubmit={join} onError={previewError}/>
      </div>
      {warning && <p role="alert">{warning}</p>}
      {error && <p role="alert">{error}</p>}
    </section></Shell>;
  }

  return <Shell><section className="panel content">
    <h1>{stage === "invalid" ? "Meeting has ended or link is invalid" :
      stage === "left" ? "You left the meeting" : "Connection lost"}</h1>
    <div className="row actions">
      {stage !== "invalid" && <button className="btn primary" onClick={() => {
        setWarning("");
        setStage("preview");
      }}>Rejoin</button>}
      <Link className="btn" href="/">Home</Link>
    </div>
  </section></Shell>;
}
