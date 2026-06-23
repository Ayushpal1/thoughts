export class StorageManager {
    static KEY = "knowledge-canvas";

    static save(engine) {
        const payload = {
            shapes:
                engine.shapes.map(
                    shape =>
                        engine.serializeShape(shape)
                ),
            nodes: engine.nodes,
            connections:
                engine.connections
        };

        localStorage.setItem(
            this.KEY,
            JSON.stringify(payload)
        );
    }

    static load() {
        const raw =
            localStorage.getItem(this.KEY);

        if (!raw) {
            return {
                shapes: [],
                nodes: [],
                connections: []
            };
        }

        return JSON.parse(raw);
    }
}
