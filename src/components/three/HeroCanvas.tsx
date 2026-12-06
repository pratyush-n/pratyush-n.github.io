import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, Lightformer, OrbitControls, useGLTF } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import type { AstrolabeMode } from '../../data/portfolioData'
import { WebGLErrorBoundary } from './WebGLErrorBoundary'
import { useInView } from '../../hooks/useInView'

const MODE_PALETTES: Record<
  AstrolabeMode,
  {
    key: string
    rim: string
    core: string
    particleA: string
    particleB: string
    spinMult: number
  }
> = {
  astrolabe: {
    key: '#ffca72',
    rim: '#38e8ff',
    core: '#38e8ff',
    particleA: '#f5a623',
    particleB: '#38e8ff',
    spinMult: 1.0,
  },
  connectome: {
    key: '#ff7a8a',
    rim: '#f5a623',
    core: '#ff5d73',
    particleA: '#ff5d73',
    particleB: '#ffca72',
    spinMult: 1.65,
  },
  orbital: {
    key: '#38e8ff',
    rim: '#34f5a8',
    core: '#38e8ff',
    particleA: '#38e8ff',
    particleB: '#34f5a8',
    spinMult: 1.25,
  },
  lattice: {
    key: '#34f5a8',
    rim: '#38e8ff',
    core: '#34f5a8',
    particleA: '#34f5a8',
    particleB: '#f5a623',
    spinMult: 0.72,
  },
}

const AURA_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vPos;
  uniform float uTime;

  void main() {
    vPos = position;
    float pulse = sin(position.y * 5.0 + uTime * 2.2) * 0.025 + cos(position.x * 4.0 - uTime * 1.6) * 0.02;
    vec3 displaced = position + normal * pulse;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`

const AURA_FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vPos;
  uniform float uTime;
  uniform vec3 uColor;

  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 2.4);
    float bands = 0.5 + 0.5 * sin(vPos.y * 14.0 - uTime * 3.0);
    float alpha = fresnel * (0.45 + 0.35 * bands);
    gl_FragColor = vec4(uColor * (1.25 + 0.65 * fresnel), alpha * 0.72);
  }
`

const PARTICLE_VERTEX = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aMix;
  uniform float uTime;
  uniform float uModeIndex;
  varying float vMix;
  varying float vPulse;

  void main() {
    vec3 p = position;
    float angle = uTime * (0.08 + aMix * 0.06) + aPhase;

    // Gentle orbital precession + mode-driven radial breathing
    float c = cos(angle * 0.35);
    float s = sin(angle * 0.35);
    p.xz = mat2(c, -s, s, c) * p.xz;

    float wave = sin(uTime * 1.8 + aPhase * 3.0 + length(p) * 1.4);
    if (uModeIndex > 0.5 && uModeIndex < 1.5) {
      // Connectome synaptic pulse bursts
      p += normalize(p + 0.001) * wave * 0.14;
    } else if (uModeIndex >= 1.5 && uModeIndex < 2.5) {
      // Orbital equatorial compression
      p.y *= 0.58;
      p.y += sin(length(p.xz) * 1.8 - uTime * 2.4) * 0.18;
    } else if (uModeIndex >= 2.5) {
      // Conformal quantized lattice snap feel
      p = mix(p, floor(p * 2.2 + 0.5) / 2.2, 0.35);
    }

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(aScale * (34.0 / max(-mvPosition.z, 1.0)), 1.2, 7.5);
    gl_Position = projectionMatrix * mvPosition;
    vMix = aMix;
    vPulse = 0.65 + 0.35 * wave;
  }
`

const PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying float vMix;
  varying float vPulse;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = pow(smoothstep(0.5, 0.06, d), 1.6);
    vec3 col = mix(uColorA, uColorB, vMix) * (0.85 + 0.5 * vPulse);
    gl_FragColor = vec4(col, glow * 0.72);
  }
`

function NeuralAstrolabeSculpture({
  mode,
  scrollRef,
}: {
  mode: AstrolabeMode
  scrollRef: React.MutableRefObject<number>
}) {
  const { scene } = useGLTF('./models/neural_astrolabe.glb')
  const cloned = useMemo(() => scene.clone(true), [scene])

  const groupRef = useRef<THREE.Group>(null)
  const auraMatRef = useRef<THREE.ShaderMaterial>(null)
  const radarRef = useRef<THREE.Mesh>(null)

  const parts = useMemo(() => {
    return {
      outer: cloned.getObjectByName('OuterRing') ?? null,
      gold: cloned.getObjectByName('GoldGimbal') ?? null,
      sensor: cloned.getObjectByName('SensorRing') ?? null,
      lattice: cloned.getObjectByName('CoreLattice') ?? null,
      crystal: cloned.getObjectByName('CoreCrystal') ?? null,
    }
  }, [cloned])

  const auraUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#38e8ff') },
    }),
    []
  )

  const targetCoreColor = useMemo(() => new THREE.Color(), [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const pal = MODE_PALETTES[mode]
    const scroll = scrollRef.current
    const speed = pal.spinMult

    if (groupRef.current) {
      const targetRotY = state.pointer.x * 0.32 + scroll * 0.85
      const targetRotX = -state.pointer.y * 0.18 + 0.2 + scroll * 0.25
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, Math.min(delta * 2.8, 1))
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, Math.min(delta * 2.8, 1))
    }

    if (parts.outer) {
      parts.outer.rotation.z = t * 0.12 * speed
    }
    if (parts.gold) {
      parts.gold.rotation.x = 0.56 + Math.sin(t * 0.45) * 0.14
      parts.gold.rotation.y = t * 0.26 * speed
    }
    if (parts.sensor) {
      parts.sensor.rotation.x = -0.82 + Math.cos(t * 0.55) * 0.18
      parts.sensor.rotation.z = -t * 0.42 * speed
    }
    if (parts.lattice) {
      parts.lattice.rotation.y = -t * 0.34 * speed
      parts.lattice.rotation.x = t * 0.21 * speed
    }
    if (parts.crystal) {
      parts.crystal.rotation.y = t * 0.65 * speed
      parts.crystal.rotation.z = t * 0.32 * speed
      const pulse = 1 + Math.sin(t * 2.6) * 0.045
      parts.crystal.scale.setScalar(pulse)
    }

    if (auraMatRef.current) {
      auraMatRef.current.uniforms.uTime.value = t
      targetCoreColor.set(pal.core)
      auraMatRef.current.uniforms.uColor.value.lerp(targetCoreColor, Math.min(delta * 4, 1))
    }

    if (radarRef.current) {
      radarRef.current.rotation.z = t * 1.35
      const targetOpacity = mode === 'orbital' ? 0.32 : 0.0
      const mat = radarRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, Math.min(delta * 4, 1))
    }
  })

  return (
    <Float speed={1.3} rotationIntensity={0.12} floatIntensity={0.28}>
      <group ref={groupRef} position={[1.25, 0.08, 0]} scale={0.96}>
        <primitive object={cloned} />

        {/* Custom GLSL Fresnel Neural Energy Field wrapping the crystal core */}
        <mesh>
          <icosahedronGeometry args={[0.62, 4]} />
          <shaderMaterial
            ref={auraMatRef}
            vertexShader={AURA_VERTEX}
            fragmentShader={AURA_FRAGMENT}
            uniforms={auraUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Orbital SAR Radar Sweep Ring (activates in Orbital mode) */}
        <mesh ref={radarRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.45, 2.48, 64, 1, 0, Math.PI * 0.38]} />
          <meshBasicMaterial
            color="#38e8ff"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </Float>
  )
}

function ConnectomeField({ mode }: { mode: AstrolabeMode }) {
  const matRef = useRef<THREE.ShaderMaterial>(null)

  const { positions, scales, phases, mixes } = useMemo(() => {
    const count = 2000
    const pos = new Float32Array(count * 3)
    const scl = new Float32Array(count)
    const phs = new Float32Array(count)
    const mxs = new Float32Array(count)

    let seed = 42
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    for (let i = 0; i < count; i++) {
      const r = 2.6 + Math.pow(rand(), 0.72) * 5.2
      const theta = rand() * Math.PI * 2
      const phi = Math.acos(2 * rand() - 1)
      // Bias gently toward an equatorial galactic/orbital band
      const yFlatten = 0.55 + rand() * 0.45
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.cos(phi) * yFlatten
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
      scl[i] = 0.35 + rand() * 1.45
      phs[i] = rand() * Math.PI * 2
      mxs[i] = rand()
    }
    return { positions: pos, scales: scl, phases: phs, mixes: mxs }
  }, [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uModeIndex: { value: 0 },
      uColorA: { value: new THREE.Color('#f5a623') },
      uColorB: { value: new THREE.Color('#38e8ff') },
    }),
    []
  )

  const colA = useMemo(() => new THREE.Color(), [])
  const colB = useMemo(() => new THREE.Color(), [])

  useFrame((state, delta) => {
    if (!matRef.current) return
    const pal = MODE_PALETTES[mode]
    const idx = mode === 'astrolabe' ? 0 : mode === 'connectome' ? 1 : mode === 'orbital' ? 2 : 3
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    matRef.current.uniforms.uModeIndex.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uModeIndex.value,
      idx,
      Math.min(delta * 3.5, 1)
    )
    colA.set(pal.particleA)
    colB.set(pal.particleB)
    matRef.current.uniforms.uColorA.value.lerp(colA, Math.min(delta * 3.5, 1))
    matRef.current.uniforms.uColorB.value.lerp(colB, Math.min(delta * 3.5, 1))
  })

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
        <bufferAttribute attach="attributes-aMix" args={[mixes, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={PARTICLE_VERTEX}
        fragmentShader={PARTICLE_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function DynamicLighting({ mode }: { mode: AstrolabeMode }) {
  const keyRef = useRef<THREE.PointLight>(null)
  const rimRef = useRef<THREE.PointLight>(null)
  const keyCol = useMemo(() => new THREE.Color(), [])
  const rimCol = useMemo(() => new THREE.Color(), [])

  useFrame((_, delta) => {
    const pal = MODE_PALETTES[mode]
    keyCol.set(pal.key)
    rimCol.set(pal.rim)
    if (keyRef.current) keyRef.current.color.lerp(keyCol, Math.min(delta * 4, 1))
    if (rimRef.current) rimRef.current.color.lerp(rimCol, Math.min(delta * 4, 1))
  })

  return (
    <>
      <ambientLight intensity={0.35} color="#c5d2eb" />
      <pointLight ref={keyRef} position={[5.5, 4.2, 5.2]} intensity={85} distance={22} decay={2} color="#ffca72" />
      <pointLight ref={rimRef} position={[-6.0, 2.5, -4.5]} intensity={110} distance={24} decay={2} color="#38e8ff" />
      <pointLight position={[0, -5.0, 3.5]} intensity={28} distance={18} decay={2} color="#34f5a8" />
    </>
  )
}

export function HeroCanvas({ mode }: { mode: AstrolabeMode }) {
  const scrollRef = useRef(0)
  const { ref, inView } = useInView('200px')

  useEffect(() => {
    const onScroll = () => {
      scrollRef.current = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.6)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div ref={ref} className="h-full w-full">
      <WebGLErrorBoundary>
        <Canvas
          frameloop={inView ? 'always' : 'demand'}
          dpr={[1, 1.75]}
          camera={{ position: [0.2, 0.85, 7.8], fov: 38 }}
          gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
          className="h-full w-full"
        >
          <color attach="background" args={['#06070a']} />
          <fog attach="fog" args={['#06070a', 9, 21]} />

          <DynamicLighting mode={mode} />

          {/* Self-contained procedural studio reflection environment (zero external HDRI CDN dependency) */}
          <Environment resolution={256} frames={1}>
            <Lightformer form="ring" intensity={2.6} color="#ffca72" scale={6} position={[4, 4, 3]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={3.2} color="#38e8ff" scale={[8, 2, 1]} position={[-6, 2, -4]} target={[0, 0, 0]} />
            <Lightformer form="circle" intensity={1.8} color="#ffffff" scale={4} position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <Lightformer form="rect" intensity={1.4} color="#34f5a8" scale={[6, 2, 1]} position={[0, -5, 4]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <NeuralAstrolabeSculpture mode={mode} scrollRef={scrollRef} />
            <ConnectomeField mode={mode} />
          </Suspense>

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            rotateSpeed={0.5}
            minPolarAngle={Math.PI * 0.22}
            maxPolarAngle={Math.PI * 0.78}
          />

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={0.95} intensity={0.52} radius={0.52} />
            <Vignette eskil={false} offset={0.22} darkness={0.62} />
          </EffectComposer>
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  )
}

useGLTF.preload('./models/neural_astrolabe.glb')
