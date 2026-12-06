import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { SKILL_DOMAINS } from '../../data/portfolioData'
import { WebGLErrorBoundary } from './WebGLErrorBoundary'
import { useInView } from '../../hooks/useInView'

interface NodePoint {
  position: THREE.Vector3
  domainId: string
  color: string
  isHub: boolean
}

function ConstellationGraph({ activeDomainId }: { activeDomainId: string }) {
  const groupRef = useRef<THREE.Group>(null)

  const { nodes, edgePositions, edgeColors } = useMemo(() => {
    const pts: NodePoint[] = []
    const hubs: { id: string; pos: THREE.Vector3; color: string }[] = []

    const nDomains = SKILL_DOMAINS.length
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))

    SKILL_DOMAINS.forEach((domain, dIdx) => {
      const y = 1 - (dIdx / (nDomains - 1)) * 1.45 - 0.15
      const r = Math.sqrt(Math.max(0.15, 1 - y * y)) * 1.55
      const theta = goldenAngle * dIdx * 2.1
      const hubPos = new THREE.Vector3(Math.cos(theta) * r, y * 1.4, Math.sin(theta) * r)
      hubs.push({ id: domain.id, pos: hubPos, color: domain.color })
      pts.push({ position: hubPos, domainId: domain.id, color: domain.color, isHub: true })

      domain.items.forEach((_, iIdx) => {
        const subAngle = (iIdx / domain.items.length) * Math.PI * 2
        const subTilt = ((iIdx % 3) - 1) * 0.42
        const offset = new THREE.Vector3(
          Math.cos(subAngle) * 0.68,
          subTilt * 0.65,
          Math.sin(subAngle) * 0.68
        )
        const p = hubPos.clone().add(offset).normalize().multiplyScalar(1.65 + (iIdx % 3) * 0.24)
        pts.push({ position: p, domainId: domain.id, color: domain.color, isHub: false })
      })
    })

    // Build synaptic edges (hub-to-skill + cross-domain hub links)
    const segs: number[] = []
    const cols: number[] = []

    const addEdge = (a: THREE.Vector3, b: THREE.Vector3, colHex: string, dim = 1.0) => {
      const c = new THREE.Color(colHex).multiplyScalar(dim)
      segs.push(a.x, a.y, a.z, b.x, b.y, b.z)
      cols.push(c.r, c.g, c.b, c.r, c.g, c.b)
    }

    hubs.forEach((hub, idx) => {
      const nextHub = hubs[(idx + 1) % hubs.length]
      addEdge(hub.pos, nextHub.pos, '#949cb0', 0.45)
      addEdge(hub.pos, new THREE.Vector3(0, 0, 0), hub.color, 0.55)
    })

    pts.forEach((pt) => {
      if (pt.isHub) return
      const hub = hubs.find((h) => h.id === pt.domainId)
      if (hub) addEdge(hub.pos, pt.position, pt.color, 0.85)
    })

    return {
      nodes: pts,
      edgePositions: new Float32Array(segs),
      edgeColors: new Float32Array(cols),
    }
  }, [])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const activeIdx = SKILL_DOMAINS.findIndex((d) => d.id === activeDomainId)
    const targetY = state.clock.elapsedTime * 0.14 + activeIdx * 0.95
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, Math.min(delta * 2.2, 1))
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.14
  })

  return (
    <group ref={groupRef}>
      {/* Central observatory core */}
      <mesh>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#f5a623" emissive="#f5a623" emissiveIntensity={1.6} metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Outer translucent reference meridian */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.22, 2.245, 80]} />
        <meshBasicMaterial color="#38e8ff" transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[0.45, 0.3, 0]}>
        <ringGeometry args={[2.22, 2.24, 80]} />
        <meshBasicMaterial color="#f5a623" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>

      {/* Synaptic edges */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[edgePositions, 3]} />
          <bufferAttribute attach="attributes-color" args={[edgeColors, 3]} />
        </bufferGeometry>
        <lineBasicMaterial vertexColors transparent opacity={0.42} blending={THREE.AdditiveBlending} />
      </lineSegments>

      {/* Skill nodes */}
      {nodes.map((node, i) => {
        const isActive = node.domainId === activeDomainId
        const radius = node.isHub ? (isActive ? 0.145 : 0.1) : isActive ? 0.068 : 0.042
        return (
          <mesh key={i} position={node.position}>
            <sphereGeometry args={[radius, 14, 14]} />
            <meshStandardMaterial
              color={node.color}
              emissive={node.color}
              emissiveIntensity={isActive ? 2.1 : 0.45}
              roughness={0.2}
              metalness={0.5}
              transparent
              opacity={isActive ? 1 : 0.52}
            />
          </mesh>
        )
      })}
    </group>
  )
}

export function ConstellationCanvas({ activeDomainId }: { activeDomainId: string }) {
  const { ref, inView } = useInView('200px')

  return (
    <div ref={ref} className="h-full w-full">
      <WebGLErrorBoundary
        fallback={
          <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#0a0d14] font-mono text-xs text-muted">
            Neural Skill Constellation
          </div>
        }
      >
        <Canvas
          frameloop={inView ? 'always' : 'demand'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.4, 5.4], fov: 42 }}
          gl={{ antialias: true, alpha: true }}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        >
          <ambientLight intensity={0.45} />
          <pointLight position={[5, 5, 5]} intensity={65} color="#ffffff" />
          <pointLight position={[-5, -4, 3]} intensity={40} color="#38e8ff" />
          <ConstellationGraph activeDomainId={activeDomainId} />
          <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.55} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  )
}
