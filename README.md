# pratyush-n.github.io

My portfolio: https://pratyush-n.github.io/

Everything runs in the visitor's browser. There is no server, so it works on GitHub Pages:

- **The opening.** A street photo inside a neural network. Every sheet is a real activation from
  YOLOX. With a camera or a photo, YOLOX-Nano (ONNX, 3.7 MB) does the same live in a web worker.
- **Drone stitching.** A replay of a real run: camera positions, footprints and seams for 328 photos.
- **Krishi-Sathi.** Real Sentinel-2 passes over the six pilot sites, with the project's moisture
  model and message rules ported to TypeScript.
- **SpecGuard.** The trained YOLO11n (INT8 ONNX) finds damage that visitors draw on a board.
- **ClauseSentinel's citation check**, as a small TypeScript port.
- **NeuroFly.** 6,914 neurons from the male CNS connectome (Janelia FlyEM, v1.0), simulated as
  spiking neurons. The JavaScript matches the Python version to about 1e-15.

Camera frames and photos never leave the device. ONNX Runtime and the models download only when
someone starts a demo that needs them.

## Run it

```bash
npm install
npm run dev      # local server
npm run build    # type-check and build to dist/
```

Pushing to `main` deploys to GitHub Pages.

## Where things are

| Path | What it does |
|---|---|
| `src/content.ts` | All project data, jobs, awards and links. Most edits happen here. |
| `src/page.ts` | Page templates and section text, rendered to static HTML at build time. |
| `src/style.css` | The whole design. |
| `src/lens/` | The opening: the 3D scene (`scene.ts`) and the live network (`worker.ts`). |
| `src/stitch.ts` | The drone stitching replay. |
| `src/krishi/` | The satellite scene (`scene.ts`) and the ported moisture model and message rules (`model.ts`). |
| `src/board/` | The break-a-board demo: defect drawing (`defects.ts`), the detector (`detect.worker.ts`) and the controls (`demo.ts`). |
| `src/fly/` | The spiking network and game (`sim.ts`), the drawing (`anatomy.ts`) and the section logic (`section.ts`). |
| `src/guard.ts` | A small port of ClauseSentinel's citation check. |
| `scripts/` | Regenerate the data in `public/lens`, `public/stitch`, `public/krishi` and `public/fly`. Each script says how to run it. |
| `legacy/` | The previous version of the site. Not built or deployed. |

There is no framework. The runtime dependencies are the font, three.js and ONNX Runtime Web.
