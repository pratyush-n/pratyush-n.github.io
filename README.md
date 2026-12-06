# Pratyush Nandan — Interactive 3D Engineering Observatory & Portfolio

**Live Site:** [https://pratyush-n.github.io/](https://pratyush-n.github.io/)

An interactive 3D WebGL portfolio and resume studio engineered with **Blender 5.3.0** (procedural PBR `.glb` sculptures), **React Three Fiber**, **custom GLSL shaders**, **Three.js Postprocessing**, **Framer Motion**, and **TypeScript**.

## Highlights

- **Neural Astrolabe Hero (`public/models/neural_astrolabe.glb`)**: Custom Blender 5.3 anodized titanium & brushed champagne-gold gimbal sculpture paired with a custom GLSL Fresnel core aura, 2,000 GPU-driven connectome/orbital particles, and a live 4-mode Telemetry Lens switcher (*Astrolabe Core*, *Connectome Pulse*, *Orbital SAR Scan*, *Conformal Lattice*).
- **Flagship 3D Artifact Vault (`public/models/vault_artifacts.glb`)**: Six bespoke Blender 5.3 domain sculptures with 360° orbit inspection, X-Ray wireframe mode, architectural pipeline breakdowns, and verifiable real evidence screenshots with full-screen lightbox.
- **Interactive 3D Neural Skill Constellation**: 58-node WebGL neural sphere clustered across LLM/RAG, ML/DL, MLOps, GeoAI/3D Vision, and Full-Stack Systems.
- **Updated Resume Studio**: Synced with both the 1-Page Flagship Resume and 2-Page Comprehensive Technical CV (`public/resume/`), plus `⌘K` / `Ctrl+K` Command Palette navigation.

## Local Development

```bash
npm install
npm run dev
```

To regenerate the Blender 5.3 `.glb` models and OpenGraph studio render:

```bash
blender --background --python scripts/build_blender_assets.py
```
