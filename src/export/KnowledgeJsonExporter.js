/**
 * Produces the portable domain data for a board. Canvas-only information
 * (positions, drawings, selection state) is intentionally not included.
 */
export function createKnowledgeExport(engine) {
    const nodeById = new Map(
        engine.nodes.map(node => [node.id, node])
    );

    const connectedWordsByNodeId = new Map(
        engine.nodes.map(node => [node.id, new Set()])
    );

    // Connections in the editor are undirected, so export each endpoint as
    // a connection of the other. Invalid/stale connections are ignored.
    for (const connection of engine.connections) {
        const source = nodeById.get(connection.sourceId);
        const target = nodeById.get(connection.targetId);

        if (!source || !target) continue;

        connectedWordsByNodeId
            .get(source.id)
            .add(target.text);
        connectedWordsByNodeId
            .get(target.id)
            .add(source.text);
    }

    return {
        format: "knowledge-canvas",
        version: 1,
        words: engine.nodes.map(node => ({
            word: node.text,
            tags: [...(node.tags || [])],
            description: node.description || "",
            connections: [
                ...connectedWordsByNodeId.get(node.id)
            ].sort((a, b) => a.localeCompare(b))
        }))
    };
}

export function downloadKnowledgeExport(engine) {
    const exportData = createKnowledgeExport(engine);
    const blob = new Blob(
        [JSON.stringify(exportData, null, 2)],
        { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "knowledge-canvas-export.json";
    link.click();

    // Let the click start before releasing the temporary browser resource.
    setTimeout(() => URL.revokeObjectURL(url), 0);
}
