import {Camera} from "./Camera.js";
import {GridRenderer} from "./GridRenderer.js";

import {WordNode} from "../domain/WordNode.js";
import {Connection} from "../domain/Connection.js";
import {InteractionMode} from "../domain/InteractionMode.js";
import {Stroke} from "../domain/Stroke.js";
import {TextShape} from "../domain/TextShape.js";

import {GroupRenderer} from "../renderers/GroupRenderer.js";

import {StorageManager} from "../storage/StorageManager.js";
import {ForceSimulation} from "./ForceSimulation.js";

export class CanvasEngine {

    constructor(ctx) {

        this.ctx = ctx;

        this.camera = new Camera();

        this.grid = new GridRenderer();

        this.shapes = [];

        this.previewShape = null;

        this.activeTool = null;

        this.nodes = [];

        this.connections = [];

        this.selectedNode = null;
        this.selectedTextShape = null;
        this.draggingNode = null;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;

        this.connectionSource = null;

        this.connectionPreview = null;
        this.interactionMode = InteractionMode.IDLE;

        this.groupRenderer = new GroupRenderer();

        this.showGroups = true;
        this.showGroupLabels = true;

        this.history = [];
        this.redoStack = [];
        this.historyLimit = 10;

        this.forceSimulation = new ForceSimulation(this);

        this.load();
    }

    setTool(tool) {
        this.activeTool = tool;
    }

    addShape(shape) {
        console.log("Shapes:", this.shapes.length + 1);
        this.recordHistory();
        this.shapes.push(shape);
        this.save();
    }

    setPreviewShape(shape) {
        this.previewShape = shape;
    }

    clearPreviewShape() {
        this.previewShape = null;
    }

    normalizeNodeText(text) {
        return text.trim().toLowerCase();
    }

    findNodeByText(text, excludedId = null) {
        const normalizedText = this.normalizeNodeText(text);

        return this.nodes.find(
            node =>
                node.id !== excludedId &&
                this.normalizeNodeText(node.text) === normalizedText
        );
    }

    addNode(text, tags, description = "", x = 0, y = 0) {
        if (this.findNodeByText(text)) {
            return null;
        }

        this.recordHistory();

        const node = new WordNode(
            crypto.randomUUID(),
            text,
            tags,
            description,
            x,
            y
        );

        this.nodes.push(node);

        this.save();

        console.log(this.getGroups());

        return node;
    }

    updateNode(id, text, tags, description = "") {
        const node = this.nodes.find(n => n.id === id);

        if (!node) return;

        if (this.findNodeByText(text, id)) {
            return null;
        }

        this.recordHistory();

        node.text = text;
        node.tags = tags;
        node.description = description;

        console.log(this.getGroups());

        this.save();

        return node;
    }

    deleteNode(id) {
        this.recordHistory();

        this.nodes = this.nodes.filter(n => n.id !== id);

        this.connections = this.connections.filter(
            c =>
                c.sourceId !== id &&
                c.targetId !== id
        );

        if (this.selectedNode?.id === id) {
            this.selectedNode = null;
        }

        this.save();
    }

    addConnection(sourceId, targetId) {
        const exists = this.connections.some(
            c =>
                (c.sourceId === sourceId && c.targetId === targetId)
                ||
                (c.sourceId === targetId && c.targetId === sourceId)
        );

        if (exists) {
            return;
        }

        this.recordHistory();

        this.connections.push(new Connection(crypto.randomUUID(), sourceId, targetId));

        this.save();
    }

    getNodeById(id) {
        return this.nodes.find(n => n.id === id);
    }

    findNodeAt(point) {
        return this.nodes.find(node => node.containsPoint(point));
    }

    findTextAt(point) {
        return [...this.shapes]
            .reverse()
            .find(
                shape =>
                    shape instanceof TextShape &&
                    shape.containsPoint(point, this.ctx)
            );
    }

    addTextShape(text, x, y, color = "black") {
        this.recordHistory();

        const textShape =
            new TextShape(
                crypto.randomUUID(),
                text,
                x,
                y,
                color
            );

        this.shapes.push(textShape);
        this.selectedTextShape = textShape;

        this.save();

        return textShape;
    }

    updateTextShape(id, text) {
        const textShape =
            this.shapes.find(
                shape =>
                    shape instanceof TextShape &&
                    shape.id === id
            );

        if (!textShape) return;

        this.recordHistory();

        textShape.text = text;

        this.save();
    }

    deleteTextShape(id) {
        const textShape =
            this.shapes.find(
                shape =>
                    shape instanceof TextShape &&
                    shape.id === id
            );

        if (!textShape) return;

        this.recordHistory();

        this.shapes =
            this.shapes.filter(
                shape =>
                    !(shape instanceof TextShape && shape.id === id)
            );

        if (this.selectedTextShape?.id === id) {
            this.selectedTextShape = null;
        }

        this.save();
    }

    eraseStrokeAt(point) {
        const index =
            this.shapes.findIndex(
                shape =>
                    shape instanceof Stroke &&
                    shape.containsPoint(point, 10)
            );

        if (index < 0) return;

        this.recordHistory();

        this.shapes.splice(index, 1);
        this.save();
    }

    getGroups() {
        const groups = new Map();

        for (const node of this.nodes) {
            const tags = node.tags?.length ? node.tags : ["untagged"];

            for (const tag of tags) {
                if (!groups.has(tag)) {
                    groups.set(tag, []);
                }

                groups.get(tag).push(node);
            }
        }

        return groups;
    }

    getAllTags() {
        const tags = new Set();

        for (const node of this.nodes) {
            for (const tag of (node.tags || [])) {
                tags.add(tag);
            }
        }

        return [...tags].sort();
    }

    save() {
        StorageManager.save(this);
    }

    load() {

        const data = StorageManager.load();

        this.shapes =
            (data.shapes || []).map(
                shape =>
                    this.deserializeShape(shape)
            );

        this.nodes = data.nodes.map(
            n => new WordNode(
                n.id,
                n.text,
                n.tags || [],
                n.description || "",
                n.x,
                n.y
            )
        );

        this.connections = data.connections.map(
            c => new Connection(c.id, c.sourceId, c.targetId)
        );
    }

    recordHistory() {
        this.history.push(this.captureState());

        if (this.history.length > this.historyLimit) {
            this.history.shift();
        }

        this.redoStack = [];
    }

    undo() {
        const snapshot = this.history.pop();

        if (!snapshot) return;

        this.redoStack.push(this.captureState());
        this.restoreState(snapshot);
        this.save();
    }

    redo() {
        const snapshot = this.redoStack.pop();

        if (!snapshot) return;

        this.history.push(this.captureState());

        if (this.history.length > this.historyLimit) {
            this.history.shift();
        }

        this.restoreState(snapshot);
        this.save();
    }

    captureState() {
        return JSON.parse(
            JSON.stringify(
                {
                    shapes: this.shapes.map(
                        shape =>
                            this.serializeShape(shape)
                    ),
                    nodes: this.nodes,
                    connections: this.connections
                }
            )
        );
    }

    restoreState(snapshot) {
        this.shapes =
            (snapshot.shapes || []).map(
                shape =>
                    this.deserializeShape(shape)
            );

        this.nodes =
            (snapshot.nodes || []).map(
                n => new WordNode(
                    n.id,
                    n.text,
                    n.tags || [],
                    n.description || "",
                    n.x,
                    n.y
                )
            );

        this.connections =
            (snapshot.connections || []).map(
                c => new Connection(c.id, c.sourceId, c.targetId)
            );

        this.selectedNode = null;
        this.selectedTextShape = null;
        this.draggingNode = null;
        this.connectionSource = null;
        this.connectionPreview = null;
    }

    serializeShape(shape) {
        if (shape instanceof Stroke) {
            return {
                type: "stroke",
                points: shape.points,
                color: shape.color,
                width: shape.width
            };
        }

        if (shape instanceof TextShape) {
            return {
                type: "text",
                id: shape.id,
                text: shape.text,
                x: shape.x,
                y: shape.y,
                color: shape.color,
                size: shape.size
            };
        }

        return shape;
    }

    deserializeShape(shape) {
        if (shape.type === "text") {
            return new TextShape(
                shape.id,
                shape.text,
                shape.x,
                shape.y,
                shape.color,
                shape.size
            );
        }

        if (shape.type === "stroke" || shape.points) {
            return new Stroke(
                shape.points || [],
                shape.color,
                shape.width
            );
        }

        return shape;
    }

    render() {

        this.forceSimulation.tick();

        const ctx = this.ctx;

        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        this.grid.draw(ctx, this.camera);

        for (const connection of this.connections) {
            connection.draw(ctx, this.camera, this.getNodeById(connection.sourceId), this.getNodeById(connection.targetId));
        }

        for (const shape of this.shapes) {
            shape.draw(
                ctx,
                this.camera,
                this.selectedTextShape?.id === shape.id
            );
        }

        if (this.previewShape) {
            this.previewShape.draw(ctx, this.camera
            );
        }

        for (const node of this.nodes) {
            node.draw(ctx, this.camera, this.selectedNode?.id === node.id);
        }

        this.groupRenderer.draw(ctx, this.camera, this.getGroups(), this.showGroups, this.showGroupLabels);

        if (this.connectionPreview) {
            this.connectionPreview.draw(ctx, this.camera);
        }
    }
}
