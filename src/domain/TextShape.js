import { Drawable } from "./Drawable.js";

export class TextShape extends Drawable {
    constructor(id, text, x, y, color = "black", size = 18) {
        super();

        this.id = id;
        this.text = text;
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = size;
    }

    containsPoint(point, ctx) {
        ctx.save();
        ctx.font = `${this.size}px sans-serif`;

        const metrics = ctx.measureText(this.text);
        const width = metrics.width;
        const height = this.size;

        ctx.restore();

        return (
            point.x >= this.x - width / 2 &&
            point.x <= this.x + width / 2 &&
            point.y >= this.y - height / 2 &&
            point.y <= this.y + height / 2
        );
    }

    draw(ctx, camera, selected = false) {
        const screen =
            camera.worldToScreen({
                x: this.x,
                y: this.y
            });

        ctx.save();

        ctx.font = `${this.size * camera.zoom}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = this.color;

        if (selected) {
            const metrics = ctx.measureText(this.text);
            const padding = 6 * camera.zoom;

            ctx.strokeStyle = "#2196f3";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(
                screen.x - metrics.width / 2 - padding,
                screen.y - (this.size * camera.zoom) / 2 - padding,
                metrics.width + padding * 2,
                this.size * camera.zoom + padding * 2
            );
        }

        ctx.fillText(
            this.text,
            screen.x,
            screen.y
        );

        ctx.restore();
    }
}
