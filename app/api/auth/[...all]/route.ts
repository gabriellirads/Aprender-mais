import { auth } from "../../../auth";
export async function GET(r: Request) {
  return auth.handler(r);
}
export const POST = GET;
