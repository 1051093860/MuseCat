"use client";

import { useEffect, useRef, useState } from "react";
import { Application } from "pixi.js";

export type PixiCanvasHostProps = {
  className?: string;
  onReady?: (app: Application, container: HTMLDivElement) => void | (() => void);
  onUpdate?: (app: Application, container: HTMLDivElement) => void;
};

export function PixiCanvasHost({ className, onReady, onUpdate }: PixiCanvasHostProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const appRef = useRef<Application | null>(null);
  const baseCleanupRef = useRef<void | (() => void)>();
  const sceneCleanupRef = useRef<void | (() => void)>();
  const [readyTick, setReadyTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const container = containerRef.current;
      if (!container) return;

      const app = new Application();
      await app.init({
        backgroundAlpha: 0,
        antialias: true,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2)
      });

      if (cancelled) {
        app.destroy(true);
        return;
      }

      app.canvas.className = "nv-pixi-canvas";
      app.canvas.style.width = "100%";
      app.canvas.style.height = "100%";
      app.canvas.style.display = "block";
      app.canvas.tabIndex = 0;
      container.appendChild(app.canvas);
      appRef.current = app;

      const resize = () => {
        const rect = container.getBoundingClientRect();
        app.renderer.resize(Math.max(1, rect.width), Math.max(1, rect.height));
        app.stage.emit("nv:resize");
      };

      const observer = new ResizeObserver(resize);
      observer.observe(container);
      resize();

      baseCleanupRef.current = () => {
        observer.disconnect();
        app.destroy(true, { children: true, texture: true });
      };
      setReadyTick((v) => v + 1);
    }

    void boot();

    return () => {
      cancelled = true;
      sceneCleanupRef.current?.();
      sceneCleanupRef.current = undefined;
      baseCleanupRef.current?.();
      baseCleanupRef.current = undefined;
      appRef.current = null;
    };
  }, []);

  useEffect(() => {
    const app = appRef.current;
    const container = containerRef.current;
    if (!app || !container || !onReady) return;

    // If a canvas still uses the old "onReady captures props" pattern, we swap only the scene,
    // not the whole Pixi Application/canvas. This removes the white-screen remount flicker.
    sceneCleanupRef.current?.();
    sceneCleanupRef.current = onReady(app, container);
  }, [onReady, readyTick]);

  useEffect(() => {
    const app = appRef.current;
    const container = containerRef.current;
    if (!app || !container || !onUpdate) return;
    onUpdate(app, container);
  }, [onUpdate, readyTick]);

  return <div ref={containerRef} className={className ?? "nv-pixi-host"} />;
}
