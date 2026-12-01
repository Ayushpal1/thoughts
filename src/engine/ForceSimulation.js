/**
 * A small, dependency-free force layout for the knowledge graph. Positions
 * stay in world coordinates, so it works naturally with the existing camera.
 */
export class ForceSimulation {
    constructor(engine) {
        this.engine = engine;
        this.enabled = true;
        // Desired spacing in world units. Exposed here for future UI controls.
        this.minDistance = 140;
        this.maxDistance = 2000;
        this.repulsion = 0.012;
        this.springStrength = 0.012;
        // Nodes sharing an explicit tag gather within this distance.
        this.groupDistance = 250;
        this.groupStrength = 0.0004;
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
        const neighbors = new Map(nodes.map(node => [node.id, new Set()]));

        for (const connection of this.engine.connections) {
            if (
                !neighbors.has(connection.sourceId) ||
                !neighbors.has(connection.targetId)
            )
                continue;
            neighbors.get(connection.sourceId).add(connection.targetId);
            neighbors.get(connection.targetId).add(connection.sourceId);
        }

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
                const connected = neighbors.get(first.id).has(second.id);
                const sharedTag = (first.tags || []).some(tag =>
                    (second.tags || []).includes(tag)
                );
                // Approximate the radius of each ellipse along the line joining
                // their centers, so long labels also have room to avoid overlap.
                const ux = dx / distance;
                const uy = dy / distance;
                const radius = node =>
                    1 / Math.hypot(ux / (node.rx || 60), uy / (node.ry || 25));
                const collisionDistance = radius(first) + radius(second) + 8;
                const minimum = connected
                    ? Math.max(this.minDistance, collisionDistance)
                    : collisionDistance;
                let force =
                    distance < minimum
                        ? (minimum - distance) * this.repulsion
                        : 0;
                if (connected && distance > this.maxDistance) {
                    force -=
                        (distance - this.maxDistance) * this.springStrength;
                }
                // Respect collision and connection minimums even when grouping.
                const groupLimit = Math.max(this.groupDistance, minimum);
                if (sharedTag && distance > groupLimit) {
                    force -= (distance - groupLimit) * this.groupStrength;
                }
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

        for (const node of nodes) {
            const velocity = velocities.get(node.id);

            if (this.engine.draggingNode?.id === node.id) {
                node.vx = 0;
                node.vy = 0;
                continue;
            }

            node.vx = Math.max(
                -this.maxVelocity,
                Math.min(this.maxVelocity, velocity.x * this.damping)
            );
            node.vy = Math.max(
                -this.maxVelocity,
                Math.min(this.maxVelocity, velocity.y * this.damping)
            );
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
