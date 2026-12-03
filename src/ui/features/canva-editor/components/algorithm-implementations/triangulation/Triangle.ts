import type { Result } from "../../../../../../types/Result";
import { createPoint, type Point } from "../math/Point";
import { DirectedEdge } from "./DirectedEdge";

export class Triangle {
    private vertices: {
        a: Point;
        b: Point;
        c: Point;
    };

    private edges: {
        ab: DirectedEdge;
        bc: DirectedEdge;
        ca: DirectedEdge;
    };

    public constructor(ab: DirectedEdge, bc: DirectedEdge, ca: DirectedEdge) {
        this.vertices = {
            a: ab.getPoints().a,
            b: bc.getPoints().a,
            c: ca.getPoints().a,
        };
        this.edges = {
            ab: ab,
            bc: bc,
            ca: ca,
        };
    }

    public getVertices() {
        return this.vertices;
    }

    public getVerticesAsList() {
        return [this.vertices.a, this.vertices.b, this.vertices.c];
    }

    public getEdges() {
        return this.edges;
    }

    public getEdgesAsList() {
        return [this.edges.ab, this.edges.bc, this.edges.ca];
    }

    public getOppositeVertex(edge: DirectedEdge): Result<Point> {
        if (edge === this.edges.ab) return { success: true, value: this.vertices.c };
        if (edge === this.edges.bc) return { success: true, value: this.vertices.a };
        if (edge === this.edges.ca) return { success: true, value: this.vertices.b };

        return {
            success: false,
            error: new Error("Edge does not belong to this triangle!"),
        };
    }

    public computeCocircularPoint(): Point {
        const d =
            2 *
            (this.vertices.a.x * (this.vertices.b.y - this.vertices.c.y) +
                this.vertices.b.x * (this.vertices.c.y - this.vertices.a.y) +
                this.vertices.c.x * (this.vertices.a.y - this.vertices.b.y));

        return createPoint(
            ((this.vertices.a.x * this.vertices.a.x +
                this.vertices.a.y * this.vertices.a.y) *
                (this.vertices.b.y - this.vertices.c.y) +
                (this.vertices.b.x * this.vertices.b.x +
                    this.vertices.b.y * this.vertices.b.y) *
                    (this.vertices.c.y - this.vertices.a.y) +
                (this.vertices.c.x * this.vertices.c.x +
                    this.vertices.c.y * this.vertices.c.y) *
                    (this.vertices.a.y - this.vertices.b.y)) /
                d,

            ((this.vertices.a.x * this.vertices.a.x +
                this.vertices.a.y * this.vertices.a.y) *
                (this.vertices.c.x - this.vertices.b.x) +
                (this.vertices.b.x * this.vertices.b.x +
                    this.vertices.b.y * this.vertices.b.y) *
                    (this.vertices.a.x - this.vertices.c.x) +
                (this.vertices.c.x * this.vertices.c.x +
                    this.vertices.c.y * this.vertices.c.y) *
                    (this.vertices.b.x - this.vertices.a.x)) /
                d,
        );
    }
}
