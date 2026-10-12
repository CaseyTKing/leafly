// An error meant for the app. `code` is one of the callable error codes
// (https://firebase.google.com/docs/reference/functions/common.functionserrorcode);
// index.js turns it into an HttpsError so the message reaches the client.
// Anything else thrown is treated as an internal error and not shown.
class ClientError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

module.exports = { ClientError };
