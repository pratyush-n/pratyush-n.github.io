import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Float, Lightformer, OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { WebGLErrorBoundary } from './WebGLErrorBoundary'
import { useInView } from '../../hooks/useInView'

function ArtifactMesh({
  artifactNode,
  accentHex,
  wireframe,
}: {
  artifactNode: string
  accentHex: string
  wireframe: boolean
}) {
  const { scene } = useGLTF('./models/vault_artifacts.glb')
  const groupRef = useRef<THREE.Group>(null)

  const isolatedObject = useMemo(() => {
    const found = scene.getObjectByName(artifactNode)
    if (!found) return null
    const clone = found.clone(true)
    clone.position.set(0, 0, 0)
    clone.rotation.set(0, 0, 0)
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone())
        } else if (mesh.material) {
          mesh.material = mesh.material.clone()
        }
      }
    })
    return clone
  }, [scene, artifactNode])

  useEffect(() => {
    if (!isolatedObject) return
    isolatedObject.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m) => {
          if ('wireframe' in m) {
            ;(m as THREE.MeshStandardMaterial).wireframe = wireframe
          }
        })
      }
    })
  }, [isolatedObject, wireframe])

  useFrame((state) => {
    if (!groupRef.current) return
    const t = state.clock.elapsedTime
    groupRef.current.rotation.y = t * 0.45
    groupRef.current.rotation.x = 0.48 + Math.sin(t * 0.65) * 0.14
    groupRef.current.rotation.z = 0.12
  })

  if (!isolatedObject) return null

  return (
    <Float speed={1.9} rotationIntensity={0.18} floatIntensity={0.28}>
      <group scale={1.12}>
        <group ref={groupRef}>
          <primitive object={isolatedObject} />
        </group>
        {/* Precision orbital pedestal ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.35, 0]}>
          <ringGeometry args={[1.22, 1.29, 64]} />
          <meshBasicMaterial color={accentHex} transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </Float>
  )
}

export function ArtifactStageCanvas({
  artifactNode,
  accentHex,
  wireframe,
}: {
  artifactNode: string
  accentHex: string
  wireframe: boolean
}) {
  const { ref, inView } = useInView('200px')

  return (
    <div ref={ref} className="h-full w-full">
      <WebGLErrorBoundary
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-[#0a0d14] font-mono text-xs text-muted">
            3D Artifact Preview
          </div>
        }
      >
        <Canvas
          frameloop={inView ? 'always' : 'demand'}
          dpr={[1, 1.75]}
          camera={{ position: [0, 1.05, 3.85], fov: 38 }}
          gl={{ antialias: true, alpha: true }}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        >
          <ambientLight intensity={0.55} />
          <pointLight position={[4, 4, 4]} intensity={95} color="#ffdfa3" />
          <pointLight position={[-4, 2.5, -3]} intensity={120} color={accentHex} />
          <pointLight position={[0, -3.5, 3.5]} intensity={48} color="#ffffff" />

          <Environment resolution={128} frames={1}>
            <Lightformer form="ring" intensity={2.8} color="#ffffff" scale={5} position={[3, 4, 3]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={3.6} color={accentHex} scale={[6, 2, 1]} position={[-4, 1, -4]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <ArtifactMesh artifactNode={artifactNode} accentHex={accentHex} wireframe={wireframe} />
            <ContactShadows position={[0, -1.55, 0]} opacity={0.48} scale={6} blur={2.2} far={3.5} color={accentHex} />
          </Suspense>

          <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  )
}

useGLTF.preload('./models/vault_artifacts.glb')
