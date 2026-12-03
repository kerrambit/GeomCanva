import { useState } from "react";
import { Circle, Layer, Line, Stage } from "react-konva";
import { useCanvasEditorColors } from "../../../hooks/useCanvasEditorColors";
import type { TriangulationOptions } from "./TriangulationOptions";
import { type Point } from "../math/Point";
import {
    LINE_DASH,
    LINE_WIDTH,
    POINT_FILL_DARK,
    POINT_FILL_LIGHT,
    POINT_RADIUS_BIG,
    POINT_RADIUS_NORMAL,
    POINT_SHADOW_BLUR,
    POINT_SHADOW_OPACITY,
} from "../common/CanvasConstants";
import type { FlatVoronaiDiagram } from "./TriangulationManager";

export type DelaunayTriangulationCanvas = {
    canvasSize: { width: number; height: number };
    options: TriangulationOptions;
    points: Point[];
    flatTriangulationSet: number[];
    voronaiDiagram: FlatVoronaiDiagram | null;
    onAddPoint: (x: number, y: number) => void;
    onDeletePoint: (id: string) => void;
    onMovePoint: (id: string, x: number, y: number) => void;
};

const VORONAI_COLORS = {
    light: { lines: "#C92A2A", points: "#1864AB" },
    dark: { lines: "#FF6B6B", points: "#4DABF7" },
} as const;

function chunk(flat: number[], size: number): number[][] {
    const chunks: number[][] = [];
    for (let i = 0; i + size <= flat.length; i += size) {
        const part = flat.slice(i, i + size);
        if (part.every((value) => Number.isFinite(value))) {
            chunks.push(part);
        }
    }
    return chunks;
}

const WAVE_AMPLITUDE = 4;
const WAVE_LENGTH = 22;
const WAVE_STEP = 3;
const WAVE_TAPER = 0.6;

/**
 * Builds a sine-wave polyline ("snake") from (x1, y1) to (x2, y2).
 */
function buildSnakePoints(x1: number, y1: number, x2: number, y2: number): number[] {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);

    if (length === 0) {
        return [x1, y1, x2, y2];
    }

    const ux = dx / length;
    const uy = dy / length;
    const nx = -uy;
    const ny = ux;

    const steps = Math.max(2, Math.ceil(length / WAVE_STEP));
    const result: number[] = [];

    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const distance = t * length;
        const amplitude = WAVE_AMPLITUDE * (1 - WAVE_TAPER * t);
        const offset = amplitude * Math.sin((2 * Math.PI * distance) / WAVE_LENGTH);

        result.push(x1 + ux * distance + nx * offset, y1 + uy * distance + ny * offset);
    }

    return result;
}

export function DelaunayTriangulationCanvas(props: DelaunayTriangulationCanvas) {
    const { scheme, schemeAdjustedPrimaryColor } = useCanvasEditorColors();

    // Currently hovered point.
    const [hoveredPointId, setHoveredPointId] = useState<string | null>(null);

    // Prepare diagonals for rendering (chunks of 4).
    const diagonals = chunk(props.flatTriangulationSet, 4);

    // Prepare Voronai diagram for rendering.
    const voronaiSegments = props.voronaiDiagram
        ? chunk(props.voronaiDiagram.flatSegmentSet, 4)
        : [];
    const voronaiSnakes = props.voronaiDiagram
        ? chunk(props.voronaiDiagram.flatRaySet, 4).map(([x1, y1, x2, y2]) =>
              buildSnakePoints(x1, y1, x2, y2),
          )
        : [];
    const voronaiVertices = props.voronaiDiagram?.cocircularPoints ?? [];

    // Render the component.
    return (
        <Stage
            width={props.canvasSize.width}
            height={props.canvasSize.height}
            onClick={(event) => {
                // Prevent adding points if clicking an existing circle
                if (!props.options.addableMode || event.target.className === "Circle") {
                    return;
                }

                const position = event.target.getStage()?.getPointerPosition();

                if (position) {
                    props.onAddPoint(position.x, position.y);
                }
            }}
        >
            <Layer>
                {diagonals.map((diagonalPoints, index) => (
                    <Line
                        key={`diag-${index}`}
                        points={diagonalPoints}
                        stroke={schemeAdjustedPrimaryColor}
                        strokeWidth={LINE_WIDTH}
                        dash={LINE_DASH}
                        closed={false}
                    />
                ))}

                {voronaiSegments.map((segmentPoints, index) => (
                    <Line
                        key={`voronai-segment-${index}`}
                        points={segmentPoints}
                        stroke={
                            scheme === "dark"
                                ? VORONAI_COLORS.dark.lines
                                : VORONAI_COLORS.light.lines
                        }
                        strokeWidth={LINE_WIDTH}
                        lineCap="round"
                        closed={false}
                        listening={false}
                    />
                ))}

                {voronaiSnakes.map((snakePoints, index) => (
                    <Line
                        key={`voronai-ray-${index}`}
                        points={snakePoints}
                        stroke={
                            scheme === "dark"
                                ? VORONAI_COLORS.dark.lines
                                : VORONAI_COLORS.light.lines
                        }
                        strokeWidth={LINE_WIDTH}
                        lineCap="round"
                        lineJoin="round"
                        closed={false}
                        listening={false}
                    />
                ))}

                {voronaiVertices.map((vertex, index) =>
                    Number.isFinite(vertex.x) && Number.isFinite(vertex.y) ? (
                        <Circle
                            key={`voronai-vertex-${index}`}
                            x={vertex.x}
                            y={vertex.y}
                            radius={POINT_RADIUS_NORMAL}
                            fill={
                                scheme === "dark"
                                    ? VORONAI_COLORS.dark.points
                                    : VORONAI_COLORS.light.points
                            }
                            listening={false}
                        />
                    ) : null,
                )}

                {props.points.map((point) => {
                    const isHovered = hoveredPointId === point.id;
                    const showGlow =
                        isHovered &&
                        (props.options.deletableMode || props.options.draggableMode);

                    return (
                        <Circle
                            key={point.id}
                            x={point.x}
                            y={point.y}
                            radius={showGlow ? POINT_RADIUS_BIG : POINT_RADIUS_NORMAL}
                            fill={scheme === "dark" ? POINT_FILL_DARK : POINT_FILL_LIGHT}
                            draggable={props.options.draggableMode}
                            shadowColor={schemeAdjustedPrimaryColor}
                            shadowBlur={showGlow ? POINT_SHADOW_BLUR : 0}
                            shadowOpacity={showGlow ? POINT_SHADOW_OPACITY : 0}
                            onClick={(event) => {
                                if (props.options.deletableMode) {
                                    setHoveredPointId(null);
                                    const container = event.target
                                        .getStage()
                                        ?.container();
                                    if (container) container.style.cursor = "default";

                                    props.onDeletePoint(point.id);
                                }
                            }}
                            onDragMove={(event) => {
                                const position = event.target.position();
                                props.onMovePoint(point.id, position.x, position.y);
                            }}
                            onMouseEnter={(event) => {
                                setHoveredPointId(point.id);
                                if (
                                    props.options.deletableMode ||
                                    props.options.draggableMode
                                ) {
                                    const container = event.target
                                        .getStage()
                                        ?.container();
                                    if (container) container.style.cursor = "pointer";
                                }
                            }}
                            onMouseLeave={(event) => {
                                setHoveredPointId(null);
                                const container = event.target.getStage()?.container();
                                if (container) container.style.cursor = "default";
                            }}
                        />
                    );
                })}
            </Layer>
        </Stage>
    );
}
