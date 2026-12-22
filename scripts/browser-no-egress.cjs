// The browser-test server accepts connections. It must not open its own.
// This patches Node's socket, UDP, and DNS entry points in this process.
// It is not an operating-system sandbox: child processes, worker threads,
// native addons, and the Playwright browser have their own network stacks.
// Loaded with node --require before the standalone server.
const dns = require("node:dns");
const dnsPromises = require("node:dns/promises");
const dgram = require("node:dgram");
const net = require("node:net");

const SOCKET_MESSAGE = "Browser test server attempted outbound network access";
const DNS_MESSAGE = "Browser test server attempted DNS resolution";

const KEEP = new Set([
  "lookup",
  "setServers",
  "getServers",
  "setDefaultResultOrder",
  "getDefaultResultOrder",
  "Resolver",
]);

function dnsError() {
  const error = new Error(DNS_MESSAGE);
  error.code = "EDNSBLOCKED";
  return error;
}

function allowedName(hostname) {
  return typeof hostname === "string" && (hostname === "localhost" || net.isIP(hostname) !== 0);
}

function blockedDns(...args) {
  const callback = args[args.length - 1];
  const error = dnsError();
  if (typeof callback === "function") {
    callback(error);
    return undefined;
  }
  return Promise.reject(error);
}

function patchCallbackLookup(target, original) {
  target.lookup = function lookup(hostname, options, callback) {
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
        return undefined;
      }
      throw error;
    }
    if (opts === undefined) return original.call(target, hostname, cb);
    return original.call(target, hostname, opts, cb);
  };
}

function patchPromiseLookup(target, original) {
  target.lookup = function lookup(hostname, options) {
    if (!allowedName(hostname)) return Promise.reject(dnsError());
    if (options === undefined) return original.call(target, hostname);
    return original.call(target, hostname, options);
  };
}

net.Socket.prototype.connect = function connect() {
  throw new Error(SOCKET_MESSAGE);
};

if (dgram.Socket?.prototype) {
  for (const name of ["connect", "send"]) {
    if (typeof dgram.Socket.prototype[name] === "function") {
      dgram.Socket.prototype[name] = function blockedDatagram() {
        throw new Error(SOCKET_MESSAGE);
      };
    }
  }
}

const originalLookup = dns.lookup;
const originalPromiseLookup = dnsPromises.lookup;
patchCallbackLookup(dns, originalLookup);
// dns.promises and node:dns/promises are the same object on current Node,
// but assign both so a future split is still covered.
patchPromiseLookup(dns.promises, originalPromiseLookup);
if (dnsPromises !== dns.promises) patchPromiseLookup(dnsPromises, originalPromiseLookup);

function blockFunctions(target) {
  const blocked = [];
  if (!target) return blocked;
  for (const name of Object.keys(target)) {
    if (KEEP.has(name) || typeof target[name] !== "function") continue;
    target[name] = blockedDns;
    blocked.push(name);
  }
  return blocked;
}

function blockResolver(ctor) {
  const blocked = [];
  if (!ctor?.prototype) return blocked;
  for (const name of Object.getOwnPropertyNames(ctor.prototype)) {
    if (name === "constructor" || typeof ctor.prototype[name] !== "function") continue;
    ctor.prototype[name] = blockedDns;
    blocked.push(name);
  }
  return blocked;
}

const blockedModuleMethods = blockFunctions(dns);
const blockedPromiseMethods = blockFunctions(dns.promises);
if (dnsPromises !== dns.promises) blockFunctions(dnsPromises);
const blockedResolverMethods = blockResolver(dns.Resolver);
const blockedPromiseResolverMethods = blockResolver(dns.promises?.Resolver);
if (dnsPromises.Resolver && dnsPromises.Resolver !== dns.promises?.Resolver) {
  blockResolver(dnsPromises.Resolver);
}

module.exports = {
  SOCKET_MESSAGE,
  DNS_MESSAGE,
  blockedModuleMethods,
  blockedPromiseMethods,
  blockedResolverMethods,
  blockedPromiseResolverMethods,
};
