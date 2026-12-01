export class GroupRenderer {
    draw(ctx, camera, groups, showGroups, showLabels) {
        if (!showGroups) return;
        ctx.save();
        for (const [tag, members] of groups) {
            const nodes = members;
            if (!nodes.length) continue;
            // Wrap padded ellipses around the group's nodes in a convex hull.
            const points = [];
            for (const node of nodes) {
                for (let i = 0; i < 16; i++) {
                    const angle = i * Math.PI / 8;
                    points.push({
                        x: node.x + Math.cos(angle) * (node.rx + 38),
                        y: node.y + Math.sin(angle) * (node.ry + 38)
                    });
                }
            }
            const hull = this.hull(points).map(point => camera.worldToScreen(point));
            const hue = [...tag].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 360, 0);
            ctx.beginPath();
            ctx.moveTo(hull[0].x, hull[0].y);
            for (const point of hull.slice(1)) ctx.lineTo(point.x, point.y);
            ctx.closePath();
            ctx.fillStyle = `hsla(${hue}, 65%, 55%, 0.09)`;
            ctx.strokeStyle = `hsla(${hue}, 65%, 45%, 0.5)`;
            ctx.lineWidth = 2;
            ctx.fill();
            ctx.stroke();
            if (showLabels) {
                const top = hull.reduce((a, b) => b.y < a.y ? b : a);
                ctx.fillStyle = `hsl(${hue}, 65%, 35%)`;
                ctx.font = "bold 14px sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "bottom";
                ctx.fillText(tag, top.x, top.y - 6);
            }
        }
        ctx.restore();
    }

    hull(points) {
        const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
        const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        const half = list => {
            const result = [];
            for (const point of list) {
                while (result.length >= 2 && cross(result[result.length - 2], result[result.length - 1], point) <= 0) result.pop();
                result.push(point);
            }
            return result;
        };
        const lower = half(sorted);
        const upper = half([...sorted].reverse());
        return lower.slice(0, -1).concat(upper.slice(0, -1));
    }
}
