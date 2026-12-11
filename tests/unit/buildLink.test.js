import { describe, expect, it } from "vitest";
import {
	compressToEncodedURIComponent,
	decompressFromEncodedURIComponent,
} from "lz-string";

// A build string in the same shape urlEncorder.js writes into shared links.
const buildString =
	"1-2-3-0-4-5-6-0-7-8-0-0-0-0-0-0:0-0-0-0-0-0-0-0-0-0-0-0-0-0-0-0:12-3-1-2-4-0-15-9-0-0-0:3";
const encoded = "IwWgTCDMIAwgLCArCAbLEB2EAODcD8AuQ0-csyo4CaUCROYFATgqMiA";

describe("build link encoding", () => {
	it("produces the same link text as before", () => {
		expect(compressToEncodedURIComponent(buildString)).toBe(encoded);
	});

	it("decodes an existing link back to the same build string", () => {
		expect(decompressFromEncodedURIComponent(encoded)).toBe(buildString);
	});
});
