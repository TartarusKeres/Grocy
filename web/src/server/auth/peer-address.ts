// Owner WP: FIX-007
import "server-only";

import http from "node:http";
import https from "node:https";

import { PEER_ADDRESS_HEADER } from "./client-address";

const INSTALLED = Symbol.for("grocy.peerAddressHeader");

type Emit = (this: unknown, event: string | symbol, ...args: unknown[]) => boolean;

/**
 * Stamps every incoming HTTP request with its TCP peer address in {@link PEER_ADDRESS_HEADER},
 * overwriting any value the client sent (FIX-007). Called once from `instrumentation.ts`; patches
 * the `request` event of `http.Server`/`https.Server`, which Next.js does not expose otherwise.
 */
export function installPeerAddressHeader(): void {
  for (const server of [http.Server, https.Server]) {
    const proto = server.prototype as unknown as { emit: Emit; [INSTALLED]?: true };
    if (Object.hasOwn(proto, INSTALLED)) continue;
    const emit = proto.emit;
    proto.emit = function (this: unknown, event, ...args) {
      if (event === "request") {
        const request = args[0] as http.IncomingMessage;
        request.headers[PEER_ADDRESS_HEADER] = request.socket.remoteAddress ?? "";
      }
      return emit.call(this, event, ...args);
    };
    proto[INSTALLED] = true;
  }
}
