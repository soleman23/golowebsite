import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const hook = fileURLToPath(new URL("./browser-no-egress.cjs", import.meta.url));
const child = `
const assert = require("node:assert/strict");
const dns = require("node:dns");
const net = require("node:net");

const secretName = "token.invalid";
let socketMessage = "";
try {
  new net.Socket().connect(9, "203.0.113.5");
} catch (error) {
  socketMessage = error.message;
}
assert.equal(socketMessage, "Browser test server attempted outbound network access");
assert.equal(socketMessage.includes("203.0.113.5"), false);

dns.lookup(secretName, (error) => {
  assert.equal(error.code, "EDNSBLOCKED");
  assert.equal(error.message, "Browser test server attempted DNS resolution");
  assert.equal(error.message.includes(secretName), false);
  dns.lookup("127.0.0.1", (literalError, address) => {
    assert.equal(literalError, null);
    assert.equal(address, "127.0.0.1");
    dns.promises.lookup(secretName).then(
      () => {
        console.error("promise lookup was allowed");
        process.exit(1);
      },
      (promiseError) => {
        assert.equal(promiseError.code, "EDNSBLOCKED");
        dns.resolve4(secretName, (resolveError) => {
          assert.equal(resolveError.code, "EDNSBLOCKED");
          const resolver = new dns.Resolver();
          resolver.resolve4(secretName, (resolverError) => {
            assert.equal(resolverError.code, "EDNSBLOCKED");
            console.log("browser egress ok");
          });
        });
      },
    );
  });
});
`;

const result = spawnSync(process.execPath, ["--require", hook, "-e", child], {
  encoding: "utf8",
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
