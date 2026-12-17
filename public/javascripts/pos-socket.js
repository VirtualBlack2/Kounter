(function () {
  var socket = null;
  var connection = null;
  var requestNumber = 0;
  var pendingRequests = new Map();
  var eventHandlers = new Map();

  function getSocketUrl() {
    var protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return Promise.resolve(protocol + '//' + location.host + '/ws');
  }

  function handleMessage(event) {
    var message;
    try {
      message = JSON.parse(event.data);
    } catch (error) {
      console.error('Register server sent invalid data.');
      return;
    }

    if (message.type === 'event') {
      var handlers = eventHandlers.get(message.event) || [];
      handlers.forEach(function (handler) {
        handler(message.data);
      });
      return;
    }

    var id = String(message.id);
    var pending = pendingRequests.get(id);
    if (!pending) return;

    clearTimeout(pending.timer);
    pendingRequests.delete(id);

    if (message.type === 'error') {
      pending.reject(new Error(message.error || 'Register request failed.'));
    } else {
      pending.resolve(message.data);
    }
  }

  function connect() {
    if (socket && socket.readyState === WebSocket.OPEN) {
      return Promise.resolve(socket);
    }
    if (connection) return connection;

    connection = getSocketUrl()
      .then(function (url) {
        return new Promise(function (resolve, reject) {
          var nextSocket = new WebSocket(url);
          var settled = false;
          socket = nextSocket;

          nextSocket.addEventListener('open', function () {
            settled = true;
            resolve(nextSocket);
          });
          nextSocket.addEventListener('message', handleMessage);
          nextSocket.addEventListener('error', function () {
            if (!settled) {
              settled = true;
              reject(new Error('Could not connect to the register server.'));
            }
          });
          nextSocket.addEventListener('close', function () {
            if (socket === nextSocket) socket = null;
            pendingRequests.forEach(function (pending) {
              clearTimeout(pending.timer);
              pending.reject(new Error('Register connection closed.'));
            });
            pendingRequests.clear();
            if (!settled) {
              settled = true;
              reject(new Error('Register connection closed.'));
            }
          });
        });
      })
      .then(function (nextSocket) {
        connection = null;
        return nextSocket;
      }, function (error) {
        connection = null;
        socket = null;
        throw error;
      });

    return connection;
  }

  function request(action, payload) {
    return connect().then(function (connectedSocket) {
      return new Promise(function (resolve, reject) {
        var id = String(++requestNumber);
        var timer = setTimeout(function () {
          pendingRequests.delete(id);
          reject(new Error('Register request timed out.'));
        }, 10000);

        pendingRequests.set(id, {
          resolve: resolve,
          reject: reject,
          timer: timer
        });

        try {
          connectedSocket.send(JSON.stringify({
            id: id,
            action: action,
            payload: payload || {}
          }));
        } catch (error) {
          clearTimeout(timer);
          pendingRequests.delete(id);
          reject(new Error('Could not send the register request.'));
        }
      });
    });
  }

  function on(eventName, handler) {
    var handlers = eventHandlers.get(eventName) || [];
    handlers.push(handler);
    eventHandlers.set(eventName, handlers);
  }

  window.KounterSocket = {
    on: on,
    request: request
  };
})();
