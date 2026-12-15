# Scintilla

**A local-first field of fading insights.**

Capture thoughts as *scintillae* — sparks — before they evaporate.  
Each spark has a half-life. Revisit it, link it to another spark, or act on it and it stays bright. Ignore it and it dims into the dark field.

This is not a notes app.  
It is not a todo list.  
It does not finish your sentences.

It is a living map of what still has your attention.

---

## Why

Most tools assume every thought deserves permanent storage.  
Scintilla assumes the opposite: **most insights are temporary**, and the interesting signal is which ones you keep touching.

Brightness decays exponentially:

```
brightness = 0.5 ^ (age / half-life)
```

Touch a spark → its clock resets.  
Link two sparks → they appear connected in the field.  
Release a spark → it is gone.

Everything lives in your browser (`localStorage`). Nothing is sent anywhere.

---

## Features

- **Capture** with configurable half-life (1 hour → 1 month)
- **Visual field** — sparks as glowing points; links as faint threads
- **Touch** to renew brightness
- **Link / unlink** related insights
- **Fading soon** list of sparks about to go dark
- Fully offline · no accounts · no cloud

---

## Run

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
npm run preview
```

---

## Stack

- React 19 + TypeScript
- Zustand (persisted)
- Zod
- Canvas field renderer
- Fraunces + Outfit

---

## Philosophy

> The ones that keep glowing are the ones that matter.

Built as a small experiment in attention, decay, and local-first software.
