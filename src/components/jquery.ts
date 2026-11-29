import { jQueryFactory } from "jquery/factory";

// jQuery 4 throws if it is imported without a DOM, which breaks the static
// export because these modules are also evaluated on the server. Build it
// from the factory in the browser only. The legacy code that calls `$` runs
// after mount, so it never sees the server's `undefined`.
const $ = (
  typeof window === "undefined" ? undefined : jQueryFactory(window)
) as JQueryStatic;

export default $;
