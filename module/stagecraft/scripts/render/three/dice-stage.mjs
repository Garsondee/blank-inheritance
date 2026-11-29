/**
 * The dice over the plain stage. The dice are 3D things thrown into the 3D stage's own scene (dice.mjs#DiceLayer), and the
 * plain stage (render/flat) has no 3D scene, so before this a screen on the plain stage never saw a roll at all. Ingram,
 * 29 November 2026, at the cold open: "no stagecraft scene should prevent dice being thrown".
 *
 * So the plain stage gets a small 3D picture of its own for the dice alone: a transparent canvas laid over its painting,
 * with its own scene, two soft lights and a camera aimed from the same rig and view as the plain stage draws with
 * (support.mjs#aimCamera), so a die lands where it would on the 3D stage. It is made only when a roll comes, and drawn
 * only while dice are out: a slow machine on the plain stage pays nothing until somebody rolls.
 */

import * as THREE from "three";
import { aimCamera } from "./support.mjs";

export class DiceOverPlainStage {
  /** `element`: the plain stage's own element, which its painting's canvas fills. */
  constructor(element) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "stagecraft-dice-over";
    this.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;";
    element.append(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    // a warm key from above the front and a soft fill: enough for the dice's faces and numerals to read on any painting
    this.scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3a3328, 1.6));
    const key = new THREE.DirectionalLight(0xffe2bc, 1.4);
    key.position.set(-400, 1600, 1400);
    this.scene.add(key);
    this.camera = new THREE.PerspectiveCamera();
    this.size = "";
    this.drawnEmpty = false;
  }

  /** Draw the dice as they are now, over a plain stage of `width` x `height` px at `ratio`, with its rig and view. */
  draw({ rig, view, width, height, ratio = 1 }, busy = true) {
    if (!rig || !view) return;
    const size = `${width}x${height}@${ratio}`;
    if (size !== this.size) {
      this.size = size;
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(width, height, false);
    }
    if (!busy) {
      // nothing out: clear once and then leave the GPU alone
      if (!this.drawnEmpty) { this.renderer.clear(); this.drawnEmpty = true; }
      return;
    }
    this.drawnEmpty = false;
    aimCamera(this.camera, rig, view);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.canvas.remove();
  }
}
