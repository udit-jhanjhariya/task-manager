from . import socketio
from flask_socketio import emit


@socketio.on('connect')
def handle_connect():
    emit('connected', {'message': 'WebSocket connection established.'})


@socketio.on('disconnect')
def handle_disconnect():
    pass  # cleanup if needed in future
