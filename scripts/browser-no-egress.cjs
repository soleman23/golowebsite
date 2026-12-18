// The browser-test server accepts connections. It must not open its own.
// Prisma is pointed at 127.0.0.1:1 and never gets a real database.
// Loaded with node --require before the standalone server.
const dns = require("node:dns");
const net = require("node:net");

const SOCKET_MESSAGE = "Browser test server attempted outbound network access";
const DNS_MESSAGE = "Browser test server attempted DNS resolution";

function dnsError() {
  const error = new Error(DNS_MESSAGE);
  error.code = "EDNSBLOCKED";
  return error;
}

function allowedName(hostname) {
  return hostname === "localhost" || net.isIP(hostname) !== 0;
}

net.Socket.prototype.connect = function connect() {
  throw new Error(SOCKET_MESSAGE);
};

const originalLookup = dns.lookup;
dns.lookup = function lookup(hostname, options, callback) {
  let opts = options;
  let cb = callback;
  if (typeof options === "function") {
    cb = options;
    opts = undefined;
  }
  if (!allowedName(hostname)) {
    const error = dnsError();
    if (typeof cb === "function") {
      cb(error);
      return;
    }
    throw error;
  }
  if (opts === undefined) return originalLookup.call(dns, hostname, cb);
  return originalLookup.call(dns, hostname, opts, cb);
};

if (dns.promises && typeof dns.promises.lookup === "function") {
  const originalPromiseLookup = dns.promises.lookup.bind(dns.promises);
  dns.promises.lookup = function lookup(hostname, options) {
    if (!allowedName(hostname)) return Promise.reject(dnsError());
    if (options === undefined) return originalPromiseLookup(hostname);
    return originalPromiseLookup(hostname, options);
  };
}

const resolveNames = [
  "resolve",
  "resolve4",
  "resolve6",
  "resolveAny",
  "resolveCname",
  "resolveCaa",
  "resolveMx",
  "resolveNaptr",
  "resolveNs",
  "resolvePtr",
  "resolveSoa",
  "resolveSrv",
  "resolveTxt",
  "reverse",
];

function blockCallback(target, name) {
  if (typeof target[name] !== "function") return;
  target[name] = function blockedResolve(...args) {
    const callback = args[args.length - 1];
    const error = dnsError();
    if (typeof callback === "function") {
      callback(error);
      return;
    }
    throw error;
  };
}

for (const name of resolveNames) {
  blockCallback(dns, name);
  if (dns.promises) {
    dns.promises[name] = function blockedResolve() {
      return Promise.reject(dnsError());
    };
  }
}

for (const Resolver of [dns.Resolver, dns.promises && dns.promises.Resolver]) {
  if (!Resolver?.prototype) continue;
  for (const name of resolveNames) {
    if (typeof Resolver.prototype[name] !== "function") continue;
    Resolver.prototype[name] = function blockedResolve(...args) {
      const callback = args[args.length - 1];
      const error = dnsError();
      if (typeof callback === "function") {
        callback(error);
        return;
      }
      return Promise.reject(error);
    };
  }
}
