/**
 * A small, dependency-free force layout for the knowledge graph. Positions
 * stay in world coordinates, so it works naturally with the existing camera.
 */
export class ForceSimulation {
    constructor(engine) {
        this.engine = engine;
        this.enabled = true;
        this.repulsion = 18000;
        this.springLength = 180;
        this.springStrength = 0.012;
        this.damping = 0.82;
        this.maxVelocity = 18;
        this.lastPersistedAt = 0;
    }

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    tick() {
        if (!this.enabled || this.engine.nodes.length < 2) return;

        const nodes = this.engine.nodes;
        const velocities = new Map();

        for (const node of nodes) {
            velocities.set(node.id, {
                x: node.vx || 0,
                y: node.vy || 0
            });
        }

        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const first = nodes[i];
                const second = nodes[j];
                let dx = second.x - first.x;
                let dy = second.y - first.y;
                let distanceSquared = dx * dx + dy * dy;

                // Nodes created at the canvas centre need a deterministic nudge.
                if (distanceSquared < 0.01) {
                    dx = Math.sin(i * 12.9898 + j * 78.233);
                    dy = Math.cos(i * 78.233 + j * 12.9898);
                    distanceSquared = 1;
                }

                const distance = Math.sqrt(distanceSquared);
                const force = this.repulsion / distanceSquared;
                const fx = (dx / distance) * force;
                const fy = (dy / distance) * force;
                const firstVelocity = velocities.get(first.id);
                const secondVelocity = velocities.get(second.id);

                firstVelocity.x -= fx;
                firstVelocity.y -= fy;
                secondVelocity.x += fx;
                secondVelocity.y += fy;
            }
        }

        for (const connection of this.engine.connections) {
            const source = this.engine.getNodeById(connection.sourceId);
            const target = this.engine.getNodeById(connection.targetId);

            if (!source || !target) continue;

            const dx = target.x - source.x;
            const dy = target.y - source.y;
            const distance = Math.max(Math.hypot(dx, dy), 1);
            const force = (distance - this.springLength) * this.springStrength;
            const fx = (dx / distance) * force;
            const fy = (dy / distance) * force;
            const sourceVelocity = velocities.get(source.id);
            const targetVelocity = velocities.get(target.id);

            sourceVelocity.x += fx;
            sourceVelocity.y += fy;
            targetVelocity.x -= fx;
            targetVelocity.y -= fy;
        }

        for (const node of nodes) {
            const velocity = velocities.get(node.id);

            if (this.engine.draggingNode?.id === node.id) {
                node.vx = 0;
                node.vy = 0;
                continue;
            }

            node.vx = Math.max(-this.maxVelocity, Math.min(this.maxVelocity, velocity.x * this.damping));
            node.vy = Math.max(-this.maxVelocity, Math.min(this.maxVelocity, velocity.y * this.damping));
            node.x += node.vx;
            node.y += node.vy;
        }

        // Persist the settled layout without writing localStorage on every frame.
        const now = performance.now();
        if (now - this.lastPersistedAt > 1000) {
            this.engine.save();
            this.lastPersistedAt = now;
        }
    }
}
