import { Tool } from "./Tool.js";

export class TextTool extends Tool {
    constructor(engine, getColor) {
        super();

        this.engine = engine;
        this.getColor = getColor;
    }

    onPointerDown(point) {
        this.engine.selectedTextShape = null;

        const text = prompt("Enter text");

        if (!text?.trim()) return;

        this.engine.addTextShape(
            text.trim(),
            point.x,
            point.y,
            this.getColor()
        );
    }
}
