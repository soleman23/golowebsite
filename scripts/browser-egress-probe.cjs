// Spawned with --require ./browser-no-egress.cjs and a scrubbed environment.
// Exits 0 only after every check below has run. The parent requires that.
const assert = require("node:assert/strict");
const dgram = require("node:dgram");
const dns = require("node:dns");
const dnsPromises = require("node:dns/promises");
const http = require("node:http");
const net = require("node:net");

const hook = require("./browser-no-egress.cjs");
const secretName = "token.invalid";
const literal = "203.0.113.5";
const checked = [];

process.exitCode = 1;

function leak(error) {
  const parts = [error?.message, error?.cause?.message, error?.code];
  return parts.some((part) => String(part ?? "").includes(secretName) || String(part ?? "").includes(literal));
}

function assertBlocked(error) {
  assert.equal(error?.code, "EDNSBLOCKED");
  assert.equal(error?.message, hook.DNS_MESSAGE);
  assert.equal(leak(error), false);
}

function callbackError(invoke) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (!done) reject(new Error("callback was not called"));
    }, 500);
    try {
      invoke((error) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(error);
      });
    } catch (error) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(error);
    }
  });
}

async function main() {
  assert.equal(process.env.GOLO_EGRESS_SENTINEL, undefined);
  assert.equal(process.env.GITHUB_SHA, undefined);
  assert.equal(process.env.GOLO_SOURCE_REVISION, undefined);
  checked.push("env");

  for (const name of ["lookupService", "resolve4", "resolveTlsa", "reverse"]) {
    if (typeof dns[name] !== "function") continue;
    assert.equal(hook.blockedModuleMethods.includes(name), true, name);
  }

  let socketMessage = "";
  try {
    net.connect(8080, literal);
  } catch (error) {
    socketMessage = error.message;
  }
  assert.equal(socketMessage, hook.SOCKET_MESSAGE);
  assert.equal(socketMessage.includes(literal), false);
  checked.push("socket");

  const datagram = dgram.createSocket("udp4");
  let datagramMessage = "";
  try {
    datagram.send(Buffer.from("x"), 8080, literal);
  } catch (error) {
    datagramMessage = error.message;
  }
  assert.equal(datagramMessage, hook.SOCKET_MESSAGE);
  assert.equal(datagramMessage.includes(literal), false);
  try {
    datagram.close();
  } catch {
    // close is not the assertion
  }
  checked.push("dgram");

  const response = await fetch(`http://${literal}:8080/`).then(
    () => ({ allowed: true }),
    (error) => ({ allowed: false, error }),
  );
  assert.equal(response.allowed, false);
  assert.equal(leak(response.error), false);
  const fetchText = `${response.error?.message ?? ""} ${response.error?.cause?.message ?? ""}`;
  assert.equal(fetchText.includes(hook.SOCKET_MESSAGE), true);
  checked.push("fetch");

  const httpError = await new Promise((resolve) => {
    try {
      const request = http.get(`http://${literal}:8080/`, () => resolve(new Error("http was allowed")));
      request.on("error", resolve);
    } catch (error) {
      resolve(error);
    }
  });
  assert.equal(httpError.message, hook.SOCKET_MESSAGE);
  assert.equal(leak(httpError), false);
  checked.push("http");

  for (const name of hook.blockedModuleMethods) {
    const error = await callbackError((callback) => {
      if (name === "lookupService") dns.lookupService(literal, 8080, callback);
      else dns[name](secretName, callback);
    });
    assertBlocked(error);
    checked.push(name);
  }

  for (const name of hook.blockedPromiseMethods) {
    const error = await (name === "lookupService"
      ? dnsPromises.lookupService(literal, 8080)
      : dnsPromises[name](secretName)
    ).then(
      () => new Error("promise dns was allowed"),
      (rejected) => rejected,
    );
    assertBlocked(error);
    checked.push(`promises.${name}`);
  }

  const resolver = new dns.Resolver();
  for (const name of hook.blockedResolverMethods) {
    const error = await callbackError((callback) => resolver[name](secretName, callback));
    assertBlocked(error);
    checked.push(`Resolver.${name}`);
  }

  const promiseResolver = new dnsPromises.Resolver();
  for (const name of hook.blockedPromiseResolverMethods) {
    const error = await promiseResolver[name](secretName).then(
      () => new Error("promise resolver was allowed"),
      (rejected) => rejected,
    );
    assertBlocked(error);
    checked.push(`promises.Resolver.${name}`);
  }

  const v4 = await dns.promises.lookup("127.0.0.1");
  assert.equal(v4.address, "127.0.0.1");
  checked.push("literal-ipv4");
  const v6 = await dns.promises.lookup("::1");
  assert.equal(v6.address, "::1");
  checked.push("literal-ipv6");
  const local = await dns.promises.lookup("localhost");
  assert.equal(net.isIP(local.address) !== 0, true);
  checked.push("localhost");

  const missed = ["lookupService", "resolveTlsa", "dgram", "fetch", "literal-ipv4", "localhost"].filter(
    (name) => !checked.includes(name),
  );
  assert.deepEqual(missed, []);
  process.stdout.write(`checks=${checked.length}\nchecked=${checked.join(",")}\nbrowser egress ok\n`);
  process.exit(0);
}

main().catch((error) => {
  const text = `${error?.stack ?? error?.message ?? ""}`;
  const message = leak(error) || text.includes(secretName) || text.includes(literal)
    ? "egress assertion failed"
    : text;
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
