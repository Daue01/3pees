import { hostedEdgeHandler } from "../../../backend/edge.js";

Deno.serve(hostedEdgeHandler(Deno.env.toObject()));
