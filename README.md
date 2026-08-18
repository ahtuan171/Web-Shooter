# Web-Shooter 🕸️

A browser-based computer vision web application that detects hand gestures in real time: strike the classic web-slinging hand pose to shoot a web line in the exact direction you are pointing, complete with an original, hand-drawn spider superhero mask.

All vision processing runs **locally in your browser** via MediaPipe Tasks Vision powered by WebAssembly — zero video data is ever uploaded to a server.

## Features

* Landing page with an introduction, requesting camera access upon clicking "Start".
* Real-time 21-hand-landmark tracking to detect the web-slinging gesture (index and pinky extended, middle and ring fingers curled, thumb folded inward).
* Dynamic web-shooting visual effects emitting from the wrist along the index finger's trajectory, paired with a synthesized "thwip" sound effect built with the Web Audio API.
* Spider superhero mask overlaid via face tracking — with an original custom shape, pattern, and color palette free of Marvel/Sony copyrighted logos, suits, or color schemes.

## Tech Stack

* [React](https://react.dev/) + [Vite](https://vite.dev/)
* [`@mediapipe/tasks-vision`](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) (`HandLandmarker` + `FaceLandmarker`)

## Getting Started

```bash
npm install
npm run dev

```

Open your browser at the displayed local URL (default: `http://localhost:5173`).
Requires a browser with WebAssembly + `getUserMedia` support (modern versions of Chrome, Edge, or Firefox) and an active internet connection on the initial run to fetch vision models via CDN.

```bash
npm run build   # build production bundle into dist/
npm run lint    # run oxlint

```

## Disclaimer & Copyright

This is a non-commercial project inspired by the spider superhero genre. The mask, assets, and visual effects are original designs. This project does not use copyrighted logos, images, or assets belonging to Marvel or Sony, nor is it affiliated with, endorsed by, or representative of these entities.
