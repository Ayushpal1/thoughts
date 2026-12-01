import { CanvasEngine } from "./engine/CanvasEngine.js"
import { attachCanvasEvents } from "./ui/canvas.js"
import { PenTool } from "./tools/PenTool.js"
import { PanTool } from "./tools/PanTool.js"
import { EraserTool } from "./tools/EraserTool.js";
import { TextTool } from "./tools/TextTool.js";
import { NodeModal } from "./ui/NodeModal.js";
import { TodoPanel } from "./ui/TodoPanel.js";
import { downloadKnowledgeExport } from "./export/KnowledgeJsonExporter.js";
import './style.css';

// console.log("main.js loaded");
// console.log("DOM ready?", document.getElementById("colorPicker"));


const canvas = document.getElementById("canvas")
// canvas.width = window.innerWidth
// canvas.height = window.innerHeight

resizeCanvas();

const ctx = canvas.getContext("2d")
const engine = new CanvasEngine(ctx)
const nodeModal = new NodeModal(engine);
const todoPanel = new TodoPanel();

// this will get the currently selected color from the component.
const colorPicker = document.getElementById("colorPicker");
const showGroupsCheckbox = document.getElementById("showGroupsCheckbox");
const showLabelsCheckbox = document.getElementById("showLabelsCheckbox");
const penToolBtn = document.getElementById("penToolBtn");
const panToolBtn = document.getElementById("panToolBtn");
const eraserToolBtn = document.getElementById("eraserToolBtn");
const textToolBtn = document.getElementById("textToolBtn");
const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const descriptionPanel = document.getElementById("descriptionPanel");
const nodeSearchInput = document.getElementById("nodeSearchInput");
const nodeSearchResults = document.getElementById("nodeSearchResults");
const exportToolBtn = document.getElementById("exportToolBtn");

// we can either use this to abstract the functionality or directly pass the color.
const getColor = () => colorPicker.value;

// for now we are passing color directly else we should have passed getColor without ()
const pen = new PenTool(engine, getColor);
const pan = new PanTool(engine.camera)
const eraser = new EraserTool(engine);
const textTool = new TextTool(engine, getColor);

engine.panTool = pan;

engine.setTool(pen) // switch tools anytime
attachCanvasEvents(canvas, engine)

function selectTool(tool, activeButton) {
    engine.setTool(tool);

    [
        penToolBtn,
        panToolBtn,
        eraserToolBtn,
        textToolBtn
    ].forEach(
        button =>
            button.classList.toggle(
                "active",
                button === activeButton
            )
    );
}

penToolBtn.addEventListener("click",
    () => selectTool(pen, penToolBtn)
);

panToolBtn.addEventListener("click",
    () => selectTool(pan, panToolBtn)
);

eraserToolBtn.addEventListener("click",
    () => selectTool(eraser, eraserToolBtn)
);

textToolBtn.addEventListener("click",
    () => selectTool(textTool, textToolBtn)
);

undoBtn.addEventListener("click",
    () => engine.undo()
);

redoBtn.addEventListener("click",
    () => engine.redo()
);

function isTypingTarget(target) {
    return ["INPUT", "TEXTAREA"].includes(target.tagName);
}

function getSearchMatches(query) {
    const normalizedQuery =
        query.trim().toLowerCase();

    if (!normalizedQuery) {
        return [];
    }

    return engine.nodes
        .filter(
            node =>
                node.text
                    .trim()
                    .toLowerCase()
                    .startsWith(normalizedQuery)
        )
        .sort(
            (a, b) =>
                a.text.localeCompare(b.text)
        );
}

function centerNode(node) {
    canvas.width =
        window.innerWidth;

    canvas.height =
        window.innerHeight;

    engine.selectedNode = node;
    engine.selectedTextShape = null;
    engine.camera.offsetX =
        canvas.width / (2 * engine.camera.zoom) - node.x;
    engine.camera.offsetY =
        canvas.height / (2 * engine.camera.zoom) - node.y;
}

function renderSearchResults() {
    const matches =
        getSearchMatches(nodeSearchInput.value);

    nodeSearchResults.innerHTML = "";

    if (matches.length === 0) {
        nodeSearchResults.classList.add("hidden");
        return;
    }

    for (const node of matches) {
        const item = document.createElement("button");

        item.type = "button";
        item.className = "search-result";
        item.textContent = node.text;

        item.addEventListener(
            "mousedown",
            e => e.preventDefault()
        );

        item.addEventListener(
            "click",
            () => {
                centerNode(node);
                nodeSearchInput.value = node.text;
                nodeSearchResults.classList.add("hidden");
            }
        );

        nodeSearchResults.appendChild(item);
    }

    nodeSearchResults.classList.remove("hidden");
}

nodeSearchInput.addEventListener(
    "input",
    renderSearchResults
);

nodeSearchInput.addEventListener(
    "focus",
    renderSearchResults
);

nodeSearchInput.addEventListener(
    "keydown",
    e => {

        if (e.key !== "Enter") return;

        const [firstMatch] =
            getSearchMatches(nodeSearchInput.value);

        if (!firstMatch) return;

        e.preventDefault();
        centerNode(firstMatch);
        nodeSearchInput.value = firstMatch.text;
        nodeSearchResults.classList.add("hidden");
    }
);

document.addEventListener(
    "click",
    e => {

        if (e.target.closest("#searchPanel")) return;

        nodeSearchResults.classList.add("hidden");
    }
);

const addWordBtn =
    document.getElementById(
        "addWordBtn"
    );

addWordBtn.addEventListener("click",
    () => nodeModal.open()
);

exportToolBtn.addEventListener(
    "click",
    () => downloadKnowledgeExport(engine)
);

document.addEventListener(
    "keydown",
    e => {

        if (isTypingTarget(e.target)) return;

        if (!(e.ctrlKey || e.metaKey)) return;

        if (e.key.toLowerCase() === "z") {
            e.preventDefault();
            e.stopPropagation();

            if (e.shiftKey) {
                engine.redo();
            } else {
                engine.undo();
            }
        }

        if (e.key.toLowerCase() === "y") {
            e.preventDefault();
            e.stopPropagation();
            engine.redo();
        }

        if (e.code === "KeyN" || e.key.toLowerCase() === "n") {
            e.preventDefault();
            e.stopPropagation();
            nodeModal.open();
        }

        if (e.code === "KeyE" || e.key.toLowerCase() === "e") {
            if (!engine.selectedNode) return;

            e.preventDefault();
            e.stopPropagation();
            nodeModal.open(
                engine.selectedNode
            );
        }
    },
    true
);

document.addEventListener(
    "keydown",
    e => {

        if (isTypingTarget(e.target)) return;

        if (e.ctrlKey || e.metaKey) return;

        if (e.key !== "Delete" && e.key !== "Backspace") return;

        if (engine.selectedTextShape) {
            e.preventDefault();
            engine.deleteTextShape(
                engine.selectedTextShape.id
            );

            return;
        }

        if (engine.selectedNode) {
            e.preventDefault();
            engine.deleteNode(
                engine.selectedNode.id
            );

            nodeActions.style.display =
                "none";
        }
    }
);

const nodeActions =
    document.getElementById(
        "nodeActions"
    );

const editBtn =
    document.getElementById(
        "editNodeBtn"
    );

const deleteBtn =
    document.getElementById(
        "deleteNodeBtn"
    );

editBtn.addEventListener("click",
    () => {

        if (engine.selectedTextShape) {
            const shape = engine.selectedTextShape;
            const nextText = prompt("Edit text", shape.text);
            if (nextText !== null && nextText.trim()) {
                engine.updateTextShape(shape.id, nextText.trim());
            }
            return;
        }

        if (
            !engine.selectedNode
        ) return;

        nodeModal.open(
            engine.selectedNode
        );
    }
);

deleteBtn.addEventListener(
    "click",
    () => {

        if (engine.selectedTextShape) {
            engine.deleteTextShape(engine.selectedTextShape.id);
            return;
        }

        if (
            !engine.selectedNode
        ) return;

        engine.deleteNode(
            engine.selectedNode.id
        );

        nodeActions.style.display =
            "none";
    }
);

showGroupsCheckbox.addEventListener("change",
    e => {

        engine.showGroups =
            e.target.checked;
    }
);

showLabelsCheckbox.addEventListener("change",
    e => {

        engine.showGroupLabels =
            e.target.checked;
    }
);

function resizeCanvas() {

    canvas.width =
        window.innerWidth;

    canvas.height =
        window.innerHeight;
}

function updateDescriptionPanel() {
    const description =
        engine.selectedNode?.description?.trim();

    if (!description) {
        descriptionPanel.classList.add("hidden");
        descriptionPanel.textContent = "";
        return;
    }

    descriptionPanel.textContent = description;
    descriptionPanel.classList.remove("hidden");
}

window.addEventListener(
    "resize",
    resizeCanvas
);

function loop() {
    nodeActions.style.display =
        engine.selectedNode || engine.selectedTextShape
            ? "flex"
            : "none";
    updateDescriptionPanel();
    engine.render()
    requestAnimationFrame(loop)
}

loop()
