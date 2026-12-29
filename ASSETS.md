# Assets & Licences — HILO DUDE Interview (Professor Owl)

All visual and voice assets used by the Professor Owl interview experience are either created specifically for this project or loaded from open-licensed packages pinned in `package.json`. No third-party portraits, videos, stock photos, or external hotlinked art are used.

| Asset / Dependency | Source | Licence | Bundled / Size | Notes |
| --- | --- | --- | --- | --- |
| Professor Owl character SVG (14+ separate animated layers: body, waistcoat, head, facial disc, ear tufts, brows, eyelids, irises, pupils, glasses, upper beak, lower beak, wings, feet) | Original artwork drawn in inline SVG for this project (`src/components/Interview/ProfessorOwlScene.tsx`) | Project original (commercial use permitted) | Inline SVG (~18 KB JS) | Zero external requests, crisp at any DPR, 60fps compositor transforms |
| Warm academic study office SVG (wooden desk, tufted leather wingback chair, bookshelf, sunlit arched window, brass desk lamp, framed certificates, papers, inkwell, teacup) | Original artwork drawn in inline SVG for this project (`src/components/Interview/ProfessorOwlScene.tsx`) | Project original (commercial use permitted) | Inline SVG (included above) | Same 1600×900 stage behind Professor Owl |
| `kokoro-js` (`1.2.1`) | npm package (`package.json`, pinned exact version `1.2.1`) | Apache-2.0 | Existing project dependency | Runs in Web Worker (`src/workers/kokoroTts.worker.ts`) |
| Kokoro-82M ONNX voice model (`onnx-community/Kokoro-82M-v1.0-ONNX`, `q8`, voice `bm_george`) | Hugging Face / `kokoro-js` runtime download on first use, cached by browser | Apache-2.0 | ~85 MB downloaded in browser on first voice load (0 bytes added to repo) | Falls back cleanly to labelled browser voice (`speechSynthesis`) if offline or unavailable |
| `lucide-react` (`^0.546.0`) | npm package (`package.json`) | ISC | Existing project dependency | Standard UI icons |

## Environment Download Check
- Outbound HTTPS reachability check (`curl -sI --max-time 4 https://huggingface.co`) succeeded with `HTTP/2 200` during build.
- No extra art or sound files were downloaded into the repository because original multi-layer inline SVG art delivers sharper scaling, lower download size (0 KB extra media), reliable 5-shape beak animation, and zero third-party licensing risk.
