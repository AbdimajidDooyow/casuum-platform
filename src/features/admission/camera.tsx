"use client";

import { useEffect, useRef } from "react";
import jsQR from "jsqr";
import styles from "./gate.module.css";

export function Camera({
  onScan,
  onError,
  label,
}: {
  onScan: (code: string) => void;
  onError: () => void;
  label: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let disposed = false,
      stream: MediaStream | undefined,
      timer: ReturnType<typeof setTimeout> | undefined;
    const canvas = document.createElement("canvas"),
      context = canvas.getContext("2d", { willReadFrequently: true });
    function scan() {
      if (disposed) return;
      const frame = video.current;
      try {
        if (
          context &&
          frame?.videoWidth &&
          frame.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
        ) {
          const width = Math.min(frame.videoWidth, 720),
            height = Math.round((width * frame.videoHeight) / frame.videoWidth);
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          context.drawImage(frame, 0, 0, width, height);
          const pixels = context.getImageData(0, 0, width, height);
          const code = jsQR(pixels.data, width, height)?.data;
          if (code) {
            onScan(code);
            return;
          }
        }
        timer = setTimeout(scan, 160);
      } catch {
        onError();
      }
    }
    async function start() {
      try {
        if (!context || !navigator.mediaDevices) throw Error("Camera unavailable");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
          audio: false,
        });
        if (disposed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const frame = video.current;
        if (!frame) throw Error("Camera unavailable");
        for (const track of stream.getVideoTracks())
          track.addEventListener("ended", onError, { once: true });
        frame.srcObject = stream;
        await frame.play();
        scan();
      } catch {
        if (!disposed) onError();
      }
    }
    void start();
    return () => {
      disposed = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => {
        track.removeEventListener("ended", onError);
        track.stop();
      });
    };
  }, [onScan, onError]);
  return <video ref={video} muted playsInline className={styles.camera} aria-label={label} />;
}
