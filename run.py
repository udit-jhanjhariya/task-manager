# eventlet.monkey_patch() MUST be the very first call — before any other imports.
# On Windows this prevents WebSocket threading issues with Flask-SocketIO.
import eventlet
eventlet.monkey_patch()

from app import create_app, socketio

app = create_app()

if __name__ == '__main__':
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)
