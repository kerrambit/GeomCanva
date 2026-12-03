import type { Result } from "../../../../../../types/Result";
import type { Point } from "../math/Point";
import { normalizeVector, type Vector } from "../math/Vector";
import type { DelaunayTriangulation } from "./DelaunayTriangulation";
import type { DirectedEdge } from "../math/DirectedEdge";
import type { Triangle } from "../math/Triangle";

export type VoronaiSegment = {
    a: Point;
    b: Point;
};

export type VoronaiRay = {
    origin: Point;
    direction: Vector;
    distanceToEdge: number;
};

export class VoronaiDiagram {
    private segments: VoronaiSegment[] = [];
    private rays: VoronaiRay[] = [];
    private cocircularPoints: Point[] = [];

    private constructor(
        segments: VoronaiSegment[],
        rays: VoronaiRay[],
        cocircularPoints: Point[],
    ) {
        this.segments = [...segments];
        this.rays = [...rays];
        this.cocircularPoints = [...cocircularPoints];
    }

    public getCocircularPoints() {
        return this.cocircularPoints;
    }

    public getSegments() {
        return this.segments;
    }

    public getRays() {
        return this.rays;
    }

    public static create(triangulation: DelaunayTriangulation): Result<VoronaiDiagram> {
        const triangles = triangulation.getTriangles();

        const rank = new Map<Triangle, number>();
        const circumcenters = new Map<Triangle, Point>();
        const cocircularPoints: Point[] = [];

        let i = 0;
        for (const triangle of triangles) {
            const cocircularPoint = triangle.computeCocircularPoint();
            circumcenters.set(triangle, cocircularPoint);
            cocircularPoints.push(cocircularPoint);

            rank.set(triangle, i);
            i++;
        }

        const segments: VoronaiSegment[] = [];
        const rays: VoronaiRay[] = [];

        for (const triangle of triangles) {
            const circumcenter = circumcenters.get(triangle)!;

            for (const edge of triangle.getEdgesAsList()) {
                const twin = edge.getTwin()?.getTriangle();

                // Create ray.
                if (!twin) {
                    const directionResult = VoronaiDiagram.outwardDirection(
                        edge,
                        triangle,
                    );
                    if (directionResult.success) {
                        const direction = directionResult.value;
                        const middlePoint = edge.computeMiddlePoint();

                        const distanceToEdge = Math.max(
                            0,
                            (middlePoint.x - circumcenter.x) * direction.x +
                                (middlePoint.y - circumcenter.y) * direction.y,
                        );

                        rays.push({
                            origin: circumcenter,
                            direction,
                            distanceToEdge,
                        });
                    }
                    continue;
                }

                // Segment already created by the triangle before.
                if (rank.get(triangle)! > rank.get(twin)!) {
                    continue;
                }

                // Create segment.
                segments.push({ a: circumcenter, b: circumcenters.get(twin)! });
            }
        }

        return {
            success: true,
            value: new VoronaiDiagram(segments, rays, cocircularPoints),
        };
    }

    private static outwardDirection(
        edge: DirectedEdge,
        triangle: Triangle,
    ): Result<Vector> {
        const perpendicularVector = edge.computePerpendicularVector();
        const middlePoint = edge.computeMiddlePoint();
        const oppositeVertexResult = triangle.getOppositeVertex(edge);
        if (!oppositeVertexResult.success) {
            return { success: false, error: oppositeVertexResult.error };
        }
        const oppositeVertex = oppositeVertexResult.value;
        const sign =
            perpendicularVector.x * (oppositeVertex.x - middlePoint.x) +
                perpendicularVector.y * (oppositeVertex.y - middlePoint.y) <
            0
                ? 1
                : -1;

        return {
            success: true,
            value: normalizeVector({
                x: sign * perpendicularVector.x,
                y: sign * perpendicularVector.y,
            }),
        };
    }
}
