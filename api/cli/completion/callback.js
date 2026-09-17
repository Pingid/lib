import { Render } from "../core/render.js";
import { resolve } from "./resolve.js";
//#region lib/api/src/cli/completion/callback.ts
/** Leading dashes keep it clear of any declared subcommand, and out of help. */
var MARKER = "__complete";
/**
* The `__complete` protocol: one candidate per line as `value<TAB>description`, then a
* `:directive` trailer that is always present.
*
* Always resolves 0. A non-zero exit is indistinguishable from a missing binary, and
* would make every driver fall back for the wrong reason. Failures go to `err` instead,
* where they show when `__complete` is run by hand.
*
* @example callback(root, ['--', 'build', '--env', '']) // 'dev\nprod\n:none\n'
*/
var callback = async (root, argv, options = {}) => {
	const render = Render.from(options.out);
	const report = (error) => {
		const detail = error instanceof Error ? error.stack ?? error.message : String(error);
		Render.from(options.err ?? process.stderr).line(`completion failed: ${detail}`);
	};
	try {
		const rest = argv[0] === "--" ? argv.slice(1) : argv;
		const result = await resolve(root, rest.length > 0 ? rest : [""], options);
		for (const item of result.items) render.line(item.description ? `${item.value}\t${item.description}` : item.value);
		render.line(`:${result.directive}`);
		if (result.error !== void 0) report(result.error);
	} catch (error) {
		render.line(":default");
		report(error);
	}
	return 0;
};
//#endregion
export { MARKER, callback };

//# sourceMappingURL=callback.js.map