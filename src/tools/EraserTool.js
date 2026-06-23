import { Tool } from "./Tool.js";

export class EraserTool extends Tool {
    constructor(engine) {
        super();

        this.engine = engine;
        this.isErasing = false;
    }

    onPointerDown(point) {
        this.isErasing = true;
        this.engine.eraseStrokeAt(point);
    }

    onPointerMove(point) {
        if (!this.isErasing) return;

        this.engine.eraseStrokeAt(point);
    }

    onPointerUp() {
        this.isErasing = false;
    }
}
