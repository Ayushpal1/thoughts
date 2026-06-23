import { Tool } from "./Tool.js";

export class TextTool extends Tool {
    constructor(engine, getColor) {
        super();

        this.engine = engine;
        this.getColor = getColor;
    }

    onPointerDown(point) {
        const textShape =
            this.engine.findTextAt(point);

        if (textShape) {
            this.engine.selectedTextShape = textShape;

            const nextText = prompt(
                "Edit text. Leave empty to delete.",
                textShape.text
            );

            if (nextText === null) return;

            const trimmed = nextText.trim();

            if (!trimmed) {
                this.engine.deleteTextShape(textShape.id);
                return;
            }

            this.engine.updateTextShape(textShape.id, trimmed);
            return;
        }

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
