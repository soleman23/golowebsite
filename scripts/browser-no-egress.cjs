// Node HTTP, HTTPS and fetch ultimately open sockets. The test server needs
// inbound sockets only. Prisma's native engine instead receives port 1 dummy URLs.
const net = require('node:net');
net.Socket.prototype.connect = function () {
  throw new Error('Browser test server attempted outbound network access');
};
