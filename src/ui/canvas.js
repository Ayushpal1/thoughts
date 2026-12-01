import { Point } from "../domain/point";
import { PreviewConnection } from "../domain/PreviewConnection.js";
import { InteractionMode } from "../domain/InteractionMode.js";

export function attachCanvasEvents(canvas, engine) {
  // const getPoint = e => new Point(e.offsetX, e.offsetY)

  function getCanvasPoint(e) {

    const rect =
      canvas.getBoundingClientRect();

    return new Point(
      e.clientX - rect.left,
      e.clientY - rect.top
    );
  }

  function getToolPoint(screenPoint, worldPoint) {
    const tool = engine.temporaryTool || engine.activeTool;

    return tool?.usesScreenSpace
      ? screenPoint
      : worldPoint;
  }

  function getPointerTool() {
    return engine.temporaryTool || engine.activeTool;
  }

  canvas.addEventListener("pointerdown", e => {

    canvas.setPointerCapture(e.pointerId);

    const screenPoint = getCanvasPoint(e);

    const worldPoint = engine.camera.screenToWorld(screenPoint);

    if (e.button === 0 && (e.ctrlKey || e.metaKey) && engine.panTool) {
      engine.temporaryTool = engine.panTool;
      engine.interactionMode = InteractionMode.DRAWING;
      engine.temporaryTool.onPointerDown(screenPoint);
      return;
    }

    const node = engine.findNodeAt(worldPoint);

    if (e.button === 2) {
      if (node) {
        engine.connectionSource = node;
        engine.interactionMode = InteractionMode.CONNECTING;
      }

      return;
    }
    engine.selectedNode = node;

    if (node) {
      engine.selectedTextShape = null;
      engine.recordHistory();
      engine.draggingNode = node;
      engine.dragOffsetX = worldPoint.x - node.x;
      engine.dragOffsetY = worldPoint.y - node.y;
      engine.interactionMode = InteractionMode.DRAGGING_NODE;
      return;
    }

    const textShape = engine.findTextAt(worldPoint);
    engine.selectedTextShape = textShape || null;
    if (textShape && e.button === 0) {
      engine.draggingTextShape = textShape;
      engine.dragOffsetX = worldPoint.x - textShape.x;
      engine.dragOffsetY = worldPoint.y - textShape.y;
      engine.textDragRecorded = false;
      engine.interactionMode = InteractionMode.DRAGGING_TEXT;
      return;
    }

    engine.interactionMode = InteractionMode.DRAWING;
    getPointerTool()?.onPointerDown(getToolPoint(screenPoint, worldPoint));
  });

  window.addEventListener("pointermove", e => {
    const screenPoint = getCanvasPoint(e);

    const worldPoint = engine.camera.screenToWorld(screenPoint);

    switch (engine.interactionMode) {
      case InteractionMode.CONNECTING: {
        const source = engine.connectionSource;

        engine.connectionPreview =
          new PreviewConnection(
            source.x,
            source.y,
            worldPoint.x,
            worldPoint.y
          );

        return;
      }

      case InteractionMode.DRAGGING_NODE: {
        if (!engine.draggingNode) {
          return;
        }

        engine.draggingNode.x = worldPoint.x - engine.dragOffsetX;
        engine.draggingNode.y = worldPoint.y - engine.dragOffsetY;
        engine.save();

        return;
      }

      case InteractionMode.DRAGGING_TEXT: {
        const shape = engine.draggingTextShape;
        if (!shape) return;
        const x = worldPoint.x - engine.dragOffsetX;
        const y = worldPoint.y - engine.dragOffsetY;
        if (x === shape.x && y === shape.y) return;
        if (!engine.textDragRecorded) {
          engine.recordHistory();
          engine.textDragRecorded = true;
        }
        shape.x = x;
        shape.y = y;
        return;
      }

      case InteractionMode.DRAWING: {
        getPointerTool()?.onPointerMove(getToolPoint(screenPoint, worldPoint));
        return;
      }

      case InteractionMode.IDLE:
      default:
        return;
    }
  });

  window.addEventListener("pointerup", e => {

    const screenPoint = getCanvasPoint(e);

    const worldPoint = engine.camera.screenToWorld(screenPoint);

    const previousMode = engine.interactionMode;

    canvas.releasePointerCapture(e.pointerId);

    engine.interactionMode = InteractionMode.IDLE;

    switch (previousMode) {

      case InteractionMode.DRAWING: {
        getPointerTool()?.onPointerUp(getToolPoint(screenPoint, worldPoint));
        engine.temporaryTool = null;
        break;
      }

      case InteractionMode.CONNECTING: {
        const target = engine.findNodeAt(worldPoint);

        if (target && target.id !== engine.connectionSource?.id) {
          engine.addConnection(engine.connectionSource.id, target.id);
        }

        engine.connectionSource = null;
        engine.connectionPreview = null;

        break;
      }

      case InteractionMode.DRAGGING_NODE: {
        engine.draggingNode = null;

        engine.save();

        break;
      }

      case InteractionMode.DRAGGING_TEXT: {
        engine.draggingTextShape = null;
        if (engine.textDragRecorded) engine.save();
        engine.textDragRecorded = false;
        break;
      }

      case InteractionMode.IDLE:
      default:
        break;

    }

  });

  canvas.addEventListener("wheel", e => {
    e.preventDefault()
    engine.camera.zoom *= e.deltaY < 0 ? 1.1 : 0.9
  })

  canvas.addEventListener(
    "contextmenu",
    e => e.preventDefault()
  );
}

export class ConnectionCreationStrategy {
  handlePointerDown(node) { }
  handlePointerMove(node) { }
  handlePointerUp(node) { }
}
