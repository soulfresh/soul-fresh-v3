import { jsonFileHandlers } from "../../../jsonFile";

// See logo/saved/route.dev.ts.
export const dynamic = "force-static";

const handlers = jsonFileHandlers("components/header/brightness.json");
export const GET = handlers.GET;
export const PUT = handlers.PUT;
