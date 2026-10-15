"use client";

import { useEffect, useRef, useState } from "react";

// Speech RMS rarely passes 0.25, so this spreads it over the sphere's 0..1 range. Tune it by eye.
const GAIN = 4;

let context: AudioContext | undefined;

// Reached from `play`, which runs on a click: Safari only starts an AudioContext inside a user gesture.
function unlockAudio() {
  context ??= new AudioContext();
  if (context.state === "suspended") context.resume();
  return context;
}

export function usePlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const analyserRef = useRef<AnalyserNode>(null);
  const samplesRef = useRef<Float32Array<ArrayBuffer>>(null);
  // Outlives the Audio, so the one created when the page shows again picks the same file back up.
  const urlRef = useRef<string>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRateState] = useState(1);

  // Created after mount and paused on cleanup, which also runs when Cache Components hides the page.
  useEffect(() => {
    const audio = new Audio();
    // The preview hosts send `Access-Control-Allow-Origin: *`; without this the analyser would mute them.
    audio.crossOrigin = "anonymous";
    const sync = () => {
      setPlaying(!audio.paused && !audio.ended);
      setTime(audio.currentTime * 1000);
      setDuration(Number.isFinite(audio.duration) ? audio.duration * 1000 : 0);
    };
    const events = ["play", "pause", "ended", "timeupdate", "durationchange"];
    events.forEach((event) => audio.addEventListener(event, sync));
    if (urlRef.current) audio.src = urlRef.current;
    audioRef.current = audio;
    return () => {
      audio.pause();
      events.forEach((event) => audio.removeEventListener(event, sync));
      audioRef.current = null;
      analyserRef.current = null;
      setPlaying(false);
    };
  }, []);

  // Loads without playing, so the duration shows before the first play.
  function load(url: string) {
    urlRef.current = url;
    const audio = audioRef.current;
    if (audio && audio.src !== url) audio.src = url;
  }

  async function play(url: string) {
    const audio = audioRef.current;
    if (!audio) return;
    load(url);
    audio.playbackRate = rate;
    if (!analyserRef.current) {
      const ctx = unlockAudio();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaElementSource(audio).connect(analyser);
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;
      samplesRef.current = new Float32Array(analyser.fftSize);
    }
    // Refused when the browser blocks autoplay; the Play button stays there to start it by hand.
    await audio.play().catch(() => {});
  }

  function pause() {
    audioRef.current?.pause();
  }

  // Also works on a file that hasn't loaded yet: the browser holds the position until it can play from there.
  function seek(ms: number) {
    const audio = audioRef.current;
    if (audio) audio.currentTime = Math.max(0, ms / 1000);
  }

  function setRate(next: number) {
    setRateState(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  function getTime() {
    return (audioRef.current?.currentTime ?? 0) * 1000;
  }

  function getAmplitude() {
    const analyser = analyserRef.current;
    const samples = samplesRef.current;
    if (!analyser || !samples) return 0;
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const sample of samples) sum += sample * sample;
    return Math.min(1, Math.sqrt(sum / samples.length) * GAIN);
  }

  return { playing, time, duration, rate, load, play, pause, seek, setRate, getTime, getAmplitude };
}
