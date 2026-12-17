import { handleApiRequest } from "../../src/edge/apiHandler";
import { EdgeEnv } from "../../src/edge/types";

export async function onRequest(context: {
  request: Request;
  env: EdgeEnv;
}): Promise<Response> {
  return handleApiRequest(context.request, context.env);
}
