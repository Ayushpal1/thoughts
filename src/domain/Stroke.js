import { Drawable } from "./drawable";

export class Stroke extends Drawable {
    constructor(points, color = "black", width = 2) {
        super();
        this.points = points;
        this.color = color;
        this.width = width;
    }

    draw(ctx, camera) {
        // mandatory valid point check.
        if (this.points.length < 2) return;

        ctx.save();  // where are these methods defined?

        ctx.strokeStyle = this.color
        ctx.lineWidth = this.width
        ctx.lineCap = "round"

        ctx.beginPath();
        const start = camera.worldToScreen(this.points[0]);
        ctx.moveTo(start.x, start.y)

        for (const p of this.points) {
            const s = camera.worldToScreen(p)
            ctx.lineTo(s.x, s.y)
        }

        ctx.stroke()

        ctx.restore(); // where are these methods defined?
    }

    containsPoint(point, radius = 8) {
        if (this.points.length === 0) return false;

        if (this.points.length === 1) {
            return this.getDistance(point, this.points[0]) <= radius;
        }

        for (let i = 1; i < this.points.length; i++) {
            if (
                this.getSegmentDistance(
                    point,
                    this.points[i - 1],
                    this.points[i]
                ) <= radius + this.width
            ) {
                return true;
            }
        }

        return false;
    }

    getDistance(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;

        return Math.sqrt(dx * dx + dy * dy);
    }

    getSegmentDistance(point, start, end) {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const lengthSquared = dx * dx + dy * dy;

        if (lengthSquared === 0) {
            return this.getDistance(point, start);
        }

        const t = Math.max(
            0,
            Math.min(
                1,
                ((point.x - start.x) * dx + (point.y - start.y) * dy) /
                    lengthSquared
            )
        );

        return this.getDistance(
            point,
            {
                x: start.x + t * dx,
                y: start.y + t * dy
            }
        );
    }

}
