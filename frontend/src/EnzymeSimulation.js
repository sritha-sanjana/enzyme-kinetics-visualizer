import React, { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Float, Stars } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";

/**
 * 3D Enzyme Component.
 * Visualizes the enzyme molecule with rotating and pulsing effects.
 * Changes color and behavior based on health scenario.
 * 
 * @param {Object} props
 * @param {number} props.vmax - Activity level (speed/pulse).
 * @param {string} props.scenario - 'none' | 'competitive' | 'non_competitive'.
 */
const Enzyme = ({ vmax, scenario }) => {
    const meshRef = useRef();

    // Target Colors
    const targetBaseColor = new THREE.Color(
        scenario === 'competitive' ? "#ef4444" :
            scenario === 'non_competitive' ? "#f59e0b" :
                scenario === 'uncompetitive' ? "#3b82f6" : "#8b5cf6"
    );
    const targetGlowColor = new THREE.Color(
        scenario === 'competitive' ? "#7f1d1d" :
            scenario === 'non_competitive' ? "#78350f" :
                scenario === 'uncompetitive' ? "#1e3a8a" : "#4c1d95"
    );

    // Rotation speed based on Vmax (activity)
    const isDeficient = scenario === 'non_competitive';

    useFrame((state, delta) => {
        if (meshRef.current) {
            // Smoothly interpolate color
            meshRef.current.material.color.lerp(targetBaseColor, delta * 2);
            meshRef.current.material.emissive.lerp(targetGlowColor, delta * 2);

            // Base rotation - Slower if deficient
            const speedMult = isDeficient ? 0.3 : 1.0;
            meshRef.current.rotation.y += delta * 0.2 * speedMult;
            meshRef.current.rotation.x += delta * 0.1 * speedMult;

            // Pulse effect based on Vmax
            const scale = 1 + Math.sin(state.clock.elapsedTime * (vmax * 0.5)) * 0.05;
            meshRef.current.scale.set(scale, scale, scale);
        }
    });

    return (
        <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
            <mesh ref={meshRef}>
                {/* TorusKnot is a classic abstract protein shape */}
                <torusKnotGeometry args={[1, 0.3, 128, 32]} />
                <meshPhysicalMaterial
                    // Initial colors (will be lerped)
                    color="#8b5cf6"
                    roughness={isDeficient ? 0.5 : 0.2}
                    metalness={isDeficient ? 0.1 : 0.8}
                    clearcoat={isDeficient ? 0 : 1}
                    clearcoatRoughness={0.1}
                    emissive="#4c1d95"
                    emissiveIntensity={isDeficient ? 0.1 : 0.5}
                    transparent
                    opacity={isDeficient ? 0.4 : 0.9}
                />
            </mesh>
        </Float>
    );
};

/**
 * 3D Particles Component.
 * Simulates substrate molecules.
 * 
 * @param {Object} props
 * @param {number} props.count - Number of particles (scaled by [S]).
 * @param {number} props.vmax - Max reaction speed.
 * @param {number} props.km - Affinity (binding probability).
 * @param {string} props.scenario - Current health scenario.
 * @param {string} props.scenario - Current health scenario.
 * @param {boolean} props.lowPowerMode - If true, reduces particle count.
 * @param {boolean} props.partyMode - If true, uses rainbow colors.
 */
const Particles = ({ count, vmax, km, scenario, lowPowerMode, partyMode }) => {
    const meshRef = useRef();
    const dummy = useMemo(() => new THREE.Object3D(), []);

    const particles = useMemo(() => {
        const temp = [];
        for (let i = 0; i < 200; i++) {
            const t = Math.random() * 100;
            const factor = 20 + Math.random() * 100;
            const speed = 0.01 + Math.random() / 200;
            const x = (Math.random() - 0.5) * 12;
            const y = (Math.random() - 0.5) * 12;
            const z = (Math.random() - 0.5) * 12;
            temp.push({ t, factor, speed, x, y, z });
        }
        return temp;
    }, []);

    const rainbowColors = useMemo(() => [
        new THREE.Color('#ff0080'),
        new THREE.Color('#ff8000'),
        new THREE.Color('#ffff00'),
        new THREE.Color('#00ff80'),
        new THREE.Color('#0080ff'),
        new THREE.Color('#8000ff')
    ], []);

    useFrame((state, delta) => {
        let effectiveCount = Math.floor(count * 20);
        if (lowPowerMode) effectiveCount = Math.min(effectiveCount, 50);
        const visibleCount = Math.min(effectiveCount, 200);

        const bindingProb = Math.max(0.05, Math.min(0.8, 0.5 / (km + 0.1)));

        particles.forEach((particle, i) => {
            if (i < visibleCount) {
                let { t, speed, x, y, z } = particle;
                const movementSpeed = (speed * (vmax || 5)) * 0.4 + 0.02;
                const time = state.clock.elapsedTime;

                let newX = x + Math.cos(time + t) * 0.01;
                let newY = y + Math.sin(time + t) * 0.01;
                let newZ = z;

                const dist = Math.sqrt(newX * newX + newY * newY + newZ * newZ);

                if (dist < 1.0) {
                    if (Math.random() < bindingProb && scenario !== 'competitive') {
                        particle.x = (Math.random() - 0.5) * 15;
                        particle.y = (Math.random() - 0.5) * 15;
                        particle.z = (Math.random() - 0.5) * 15;
                    } else {
                        particle.x = newX * 1.8;
                        particle.y = newY * 1.8;
                        particle.z = newZ * 1.8;
                    }
                } else {
                    particle.x -= (particle.x / dist) * movementSpeed;
                    particle.y -= (particle.y / dist) * movementSpeed;
                    particle.z -= (particle.z / dist) * movementSpeed;
                }

                dummy.position.set(particle.x, particle.y, particle.z);
                dummy.scale.setScalar(0.08);
                dummy.updateMatrix();
                meshRef.current.setMatrixAt(i, dummy.matrix);
            } else {
                dummy.position.set(1000, 1000, 1000);
                dummy.updateMatrix();
                meshRef.current.setMatrixAt(i, dummy.matrix);
            }
        });
        meshRef.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={meshRef} args={[null, null, 200]}>
            <sphereGeometry args={[1, 16, 16]} />
            <meshStandardMaterial
                color={partyMode ? rainbowColors[Math.floor(Date.now() / 200) % rainbowColors.length] : "#60a5fa"}
                emissive={partyMode ? rainbowColors[Math.floor(Date.now() / 200) % rainbowColors.length] : "#3b82f6"}
                emissiveIntensity={partyMode ? 3 : 2}
                toneMapped={false}
            />
        </instancedMesh>
    );
};

const Inhibitors = ({ count, scenario, lowPowerMode }) => {
    const meshRef = useRef();
    const dummy = useMemo(() => new THREE.Object3D(), []);

    const particles = useMemo(() => {
        const temp = [];
        for (let i = 0; i < 100; i++) {
            const t = Math.random() * 100;
            const speed = 0.02 + Math.random() / 150;
            const x = (Math.random() - 0.5) * 20;
            const y = (Math.random() - 0.5) * 20;
            const z = (Math.random() - 0.5) * 20;
            temp.push({ t, speed, x, y, z });
        }
        return temp;
    }, []);

    useFrame((state, delta) => {
        if (scenario === 'none' || count === 0) {
            particles.forEach((_, i) => {
                dummy.position.set(2000, 2000, 2000);
                dummy.updateMatrix();
                meshRef.current.setMatrixAt(i, dummy.matrix);
            });
            meshRef.current.instanceMatrix.needsUpdate = true;
            return;
        }

        let effectiveCount = Math.floor(count * 10);
        if (lowPowerMode) effectiveCount = Math.min(effectiveCount, 20);
        const visibleCount = Math.min(effectiveCount, 100);

        particles.forEach((particle, i) => {
            if (i < visibleCount) {
                const time = state.clock.elapsedTime;
                const dist = Math.sqrt(particle.x * particle.x + particle.y * particle.y + particle.z * particle.z);

                if (dist < 1.2) {
                    // Inhibitors "clog" the site or bounce away
                    particle.x = (Math.random() - 0.5) * 20;
                    particle.y = (Math.random() - 0.5) * 20;
                    particle.z = (Math.random() - 0.5) * 20;
                } else {
                    particle.x -= (particle.x / dist) * particle.speed;
                    particle.y -= (particle.y / dist) * particle.speed;
                    particle.z -= (particle.z / dist) * particle.speed;
                }

                dummy.position.set(particle.x, particle.y, particle.z);
                dummy.scale.setScalar(0.12);
                dummy.updateMatrix();
                meshRef.current.setMatrixAt(i, dummy.matrix);
            } else {
                dummy.position.set(2000, 2000, 2000);
                dummy.updateMatrix();
                meshRef.current.setMatrixAt(i, dummy.matrix);
            }
        });
        meshRef.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={meshRef} args={[null, null, 100]}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
                color="#ef4444"
                emissive="#7f1d1d"
                emissiveIntensity={2}
                toneMapped={false}
            />
        </instancedMesh>
    );
};

export default function EnzymeSimulation({ S, vmax, km, scenario, inhibitorConc, lowPowerMode, partyMode }) {
    return (
        <div style={{ width: '100%', height: '100%', overflow: 'hidden', background: '#020617', display: 'flex' }}>
            <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 10], fov: 45 }} style={{ flex: 1, height: '100%' }}>
                <color attach="background" args={['#020617']} />
                <PerspectiveCamera makeDefault position={[0, 0, 10]} />
                <OrbitControls enableZoom={true} enablePan={false} autoRotate autoRotateSpeed={0.5} />

                {/* Lighting */}
                <ambientLight intensity={0.2} />
                <pointLight position={[10, 10, 10]} intensity={1.5} color="#c084fc" />
                <pointLight position={[-10, -10, -10]} intensity={0.8} color="#3b82f6" />

                {/* Environment */}
                <Stars radius={100} depth={50} count={lowPowerMode ? 1000 : 5000} factor={4} saturation={0} fade speed={1} />

                {/* Game Objects */}
                <Enzyme vmax={vmax} scenario={scenario} />
                <Particles count={S} vmax={vmax} km={km} scenario={scenario} lowPowerMode={lowPowerMode} partyMode={partyMode} />
                <Inhibitors count={inhibitorConc} scenario={scenario} lowPowerMode={lowPowerMode} />

                {/* Post-Processing Effects */}
                <EffectComposer disableNormalPass>
                    <Bloom luminanceThreshold={0.5} mipmapBlur intensity={1} radius={0.4} />
                </EffectComposer>
            </Canvas>
            <div style={{
                position: 'absolute',
                bottom: '10px',
                right: '10px',
                background: 'rgba(0,0,0,0.6)',
                padding: '5px 10px',
                borderRadius: '5px',
                color: '#94a3b8',
                fontSize: '0.8rem',
                pointerEvents: 'none',
                backdropFilter: 'blur(4px)'
            }}>
                Left Click: Rotate | Scroll: Zoom
            </div>
        </div>
    );
}
