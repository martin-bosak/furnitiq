"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { N8AOPass } from "n8ao";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { useChalupa } from "./store";

/**
 * Real-time look for the Chalupa: N8AO ambient occlusion (corners, log joints, under furniture),
 * bloom on lamp shades and lit windows in the evening, then tone mapping and sRGB output.
 * Takes over rendering while mounted (useFrame priority 1).
 */
export function ChalupaFX() {
  const { gl, scene, camera, size } = useThree();
  const night = useChalupa((s) => s.night);

  const { composer, ao, bloom } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const composer = new EffectComposer(gl, target);
    const ao = new N8AOPass(scene, camera, 1, 1);
    ao.configuration.aoRadius = 1.1;
    ao.configuration.distanceFalloff = 1.0;
    ao.configuration.intensity = 2.6;
    ao.configuration.gammaCorrection = false; // OutputPass does tone mapping + sRGB
    ao.configuration.transparencyAware = true;
    ao.setQualityMode("Medium");
    composer.addPass(ao);
    // Threshold is in linear HDR: only emissive shades and glowing glass exceed it.
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.6, 1.1);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    return { composer, ao, bloom };
  }, [gl, scene, camera]);

  useEffect(() => {
    bloom.enabled = night;
    // Moonlight is dim: AO would only muddy it.
    ao.configuration.intensity = night ? 1.4 : 2.6;
  }, [night, bloom, ao]);

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
  }, [composer, gl, size]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame((_, dt) => composer.render(dt), 1);
  return null;
}
